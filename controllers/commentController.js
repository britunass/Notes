const mongoose = require('mongoose');
const Comment = require('../mongoModels/comment');
const { getNoteAccess } = require('../utils/access');

const MAX_LEN = 1000;
const room = (noteId) => `note:${noteId}`;

const toDto = (c) => ({
  id: String(c._id),
  noteId: c.noteId,
  authorId: c.authorId,
  authorEmail: c.authorEmail,
  text: c.isDeleted ? '' : c.text,
  parentId: c.parentId ? String(c.parentId) : null,
  isDeleted: c.isDeleted,
  createdAt: c.createdAt
});

async function guard(req, res) {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({ error: 'Хранилище комментариев недоступно' });
    return null;
  }
  const noteId = Number(req.params.id);
  if (!Number.isInteger(noteId)) {
    res.status(400).json({ error: 'Некорректный ID заметки' });
    return null;
  }
  const { note, access } = await getNoteAccess(noteId, req.user.id);
  if (!note || !access) {
    res.status(404).json({ error: 'Заметка не найдена' });
    return null;
  }
  return { noteId, access };
}

exports.list = async (req, res, next) => {
  try {
    const g = await guard(req, res);
    if (!g) return;
    const items = await Comment.find({ noteId: g.noteId }).sort({ createdAt: 1 });
    res.json(items.map(toDto));
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const g = await guard(req, res);
    if (!g) return;

    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    if (!text) return res.status(400).json({ error: 'Текст комментария обязателен' });
    if (text.length > MAX_LEN) {
      return res.status(400).json({ error: `Комментарий длиннее ${MAX_LEN} символов` });
    }

    let parentId = null;
    if (req.body.parentId) {
      if (!mongoose.isValidObjectId(req.body.parentId)) {
        return res.status(400).json({ error: 'Некорректный parentId' });
      }
      const parent = await Comment.findOne({ _id: req.body.parentId, noteId: g.noteId });
      if (!parent) return res.status(404).json({ error: 'Родительский комментарий не найден' });
      parentId = parent._id;
    }

    const c = await Comment.create({
      noteId: g.noteId,
      authorId: req.user.id,
      authorEmail: req.user.email,
      text,
      parentId
    });

    const dto = toDto(c);
    req.app.get('io').to(room(g.noteId)).emit('comment:added', dto);
    res.status(201).json(dto);
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    const g = await guard(req, res);
    if (!g) return;

    const { commentId } = req.params;
    if (!mongoose.isValidObjectId(commentId)) {
      return res.status(400).json({ error: 'Некорректный ID комментария' });
    }
    const c = await Comment.findOne({ _id: commentId, noteId: g.noteId });
    if (!c || c.isDeleted) return res.status(404).json({ error: 'Комментарий не найден' });

    if (c.authorId !== req.user.id && g.access !== 'owner') {
      return res.status(403).json({ error: 'Удалить может автор или владелец заметки' });
    }

    const io = req.app.get('io');
    const hasReplies = await Comment.exists({ parentId: c._id });

    if (hasReplies) {
      c.isDeleted = true;
      c.text = '';
      await c.save();
      io.to(room(g.noteId)).emit('comment:deleted', { noteId: g.noteId, removed: [], softDeleted: String(c._id) });
      return res.json({ removed: [], softDeleted: String(c._id) });
    }

    const removed = [String(c._id)];
    await c.deleteOne();
    let parentId = c.parentId;
    while (parentId) {
      const parent = await Comment.findById(parentId);
      if (!parent || !parent.isDeleted) break;
      if (await Comment.exists({ parentId: parent._id })) break;
      removed.push(String(parent._id));
      parentId = parent.parentId;
      await parent.deleteOne();
    }

    io.to(room(g.noteId)).emit('comment:deleted', { noteId: g.noteId, removed, softDeleted: null });
    res.json({ removed, softDeleted: null });
  } catch (err) { next(err); }
};