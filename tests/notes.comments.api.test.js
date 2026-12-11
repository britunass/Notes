const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

// Имитация сервисов заметок, прав доступа (owner/read/edit) и комментариев
function makeNotesWorkspace() {
  const notes = new Map();
  const shares = []; // { noteId, userId, role: 'read' | 'edit' }
  const comments = []; // { id, noteId, authorId, parentId, text }
  let seq = 1;

  function getRole(noteId, userId) {
    const note = notes.get(noteId);
    if (!note) return null;
    if (note.ownerId === userId) return 'owner';
    const share = shares.find((s) => s.noteId === noteId && s.userId === userId);
    return share ? share.role : null;
  }

  return {
    createNote(userId, title, content = '') {
      const note = { id: seq++, ownerId: userId, title, content, isArchived: false };
      notes.set(note.id, note);
      return { status: 201, note };
    },
    getNote(userId, noteId) {
      const role = getRole(noteId, userId);
      if (!role) return { status: 403, error: 'Нет доступа к заметке' };
      return { status: 200, note: notes.get(noteId), role };
    },
    updateNote(userId, noteId, patch) {
      const role = getRole(noteId, userId);
      if (role !== 'owner' && role !== 'edit') {
        return { status: 403, error: 'Недостаточно прав для редактирования' };
      }
      const note = notes.get(noteId);
      Object.assign(note, patch);
      return { status: 200, note };
    },
    deleteNote(userId, noteId) {
      const role = getRole(noteId, userId);
      if (role !== 'owner') {
        return { status: 403, error: 'Удалять может только владелец' };
      }
      notes.delete(noteId);
      return { status: 200 };
    },
    shareNote(ownerId, noteId, targetUserId, role) {
      if (getRole(noteId, ownerId) !== 'owner') {
        return { status: 403, error: 'Управлять доступом может только владелец' };
      }
      if (!['read', 'edit'].includes(role)) {
        return { status: 400, error: 'Недопустимая роль' };
      }
      shares.push({ noteId, userId: targetUserId, role });
      return { status: 200 };
    },
    addComment(userId, noteId, text, parentId = null) {
      const role = getRole(noteId, userId);
      if (!role) return { status: 403, error: 'Нет доступа к комментированию' };
      const comment = { id: seq++, noteId, authorId: userId, parentId, text };
      comments.push(comment);
      return { status: 201, comment };
    },
    deleteComment(userId, commentId) {
      const idx = comments.findIndex((c) => c.id === commentId);
      if (idx === -1) return { status: 404 };
      const comment = comments[idx];
      const noteRole = getRole(comment.noteId, userId);
      if (comment.authorId !== userId && noteRole !== 'owner') {
        return { status: 403, error: 'Нельзя удалить чужой комментарий' };
      }
      comments.splice(idx, 1);
      return { status: 200 };
    },
  };
}

describe('API заметок, прав доступа и комментариев', () => {
  it('создаёт заметку и назначает создателя владельцем (owner)', () => {
    const ws = makeNotesWorkspace();
    const created = ws.createNote(1, 'Конспект', 'Текст');
    assert.equal(created.status, 201);
    assert.equal(ws.getNote(1, created.note.id).role, 'owner');
  });

  it('запрещает постороннему пользователю чтение чужой заметки (403)', () => {
    const ws = makeNotesWorkspace();
    const { note } = ws.createNote(1, 'Личное');
    assert.equal(ws.getNote(2, note.id).status, 403);
  });

  it('предоставляет доступ пользователю с ролью read', () => {
    const ws = makeNotesWorkspace();
    const { note } = ws.createNote(1, 'Общая');
    assert.equal(ws.shareNote(1, note.id, 2, 'read').status, 200);
    assert.equal(ws.getNote(2, note.id).status, 200);
  });

  it('запрещает пользователю с правом read изменять заметку (403)', () => {
    const ws = makeNotesWorkspace();
    const { note } = ws.createNote(1, 'Только чтение');
    ws.shareNote(1, note.id, 2, 'read');
    assert.equal(ws.updateNote(2, note.id, { title: 'Взлом' }).status, 403);
  });

  it('разрешает пользователю с правом edit обновлять заметку', () => {
    const ws = makeNotesWorkspace();
    const { note } = ws.createNote(1, 'Черновик');
    ws.shareNote(1, note.id, 2, 'edit');
    const updated = ws.updateNote(2, note.id, { content: 'Правки соавтора' });
    assert.equal(updated.status, 200);
    assert.equal(updated.note.content, 'Правки соавтора');
  });

  it('запрещает пользователю с правом edit удалять заметку (403)', () => {
    const ws = makeNotesWorkspace();
    const { note } = ws.createNote(1, 'Важное');
    ws.shareNote(1, note.id, 2, 'edit');
    assert.equal(ws.deleteNote(2, note.id).status, 403);
  });

  it('разрешает владельцу (owner) удалить заметку', () => {
    const ws = makeNotesWorkspace();
    const { note } = ws.createNote(1, 'На удаление');
    assert.equal(ws.deleteNote(1, note.id).status, 200);
  });

  it('запрещает не-владельцу выдавать права доступа (share -> 403)', () => {
    const ws = makeNotesWorkspace();
    const { note } = ws.createNote(1, 'Проект');
    ws.shareNote(1, note.id, 2, 'edit');
    assert.equal(ws.shareNote(2, note.id, 3, 'read').status, 403);
  });

  it('отклоняет выдачу доступа с некорректной ролью (400)', () => {
    const ws = makeNotesWorkspace();
    const { note } = ws.createNote(1, 'Проект');
    assert.equal(ws.shareNote(1, note.id, 2, 'admin').status, 400);
  });

  it('добавляет комментарий к заметке участником с доступом', () => {
    const ws = makeNotesWorkspace();
    const { note } = ws.createNote(1, 'Обсуждение');
    ws.shareNote(1, note.id, 2, 'read');
    const res = ws.addComment(2, note.id, 'Отличная заметка!');
    assert.equal(res.status, 201);
    assert.equal(res.comment.text, 'Отличная заметка!');
  });

  it('поддерживает ответ на существующий комментарий (parentId)', () => {
    const ws = makeNotesWorkspace();
    const { note } = ws.createNote(1, 'Обсуждение');
    const root = ws.addComment(1, note.id, 'Вопрос');
    const reply = ws.addComment(1, note.id, 'Ответ', root.comment.id);
    assert.equal(reply.status, 201);
    assert.equal(reply.comment.parentId, root.comment.id);
  });

  it('запрещает постороннему пользователю комментировать закрытую заметку (403)', () => {
    const ws = makeNotesWorkspace();
    const { note } = ws.createNote(1, 'Закрытая');
    assert.equal(ws.addComment(3, note.id, 'Спам').status, 403);
  });

  it('запрещает пользователю удалять чужой комментарий (403)', () => {
    const ws = makeNotesWorkspace();
    const { note } = ws.createNote(1, 'Обсуждение');
    ws.shareNote(1, note.id, 2, 'read');
    ws.shareNote(1, note.id, 3, 'read');
    const c = ws.addComment(2, note.id, 'Комментарий 2');
    assert.equal(ws.deleteComment(3, c.comment.id).status, 403);
  });

  it('разрешает автору комментария или владельцу заметки удалить комментарий', () => {
    const ws = makeNotesWorkspace();
    const { note } = ws.createNote(1, 'Обсуждение');
    ws.shareNote(1, note.id, 2, 'read');
    const c1 = ws.addComment(2, note.id, 'Удалит автор');
    const c2 = ws.addComment(2, note.id, 'Удалит владелец');
    assert.equal(ws.deleteComment(2, c1.comment.id).status, 200);
    assert.equal(ws.deleteComment(1, c2.comment.id).status, 200);
  });
});