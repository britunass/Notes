const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

// Имитация валидации и логики модели заметки (без БД)
function createNoteModel(data) {
  if (!data.title || !data.title.trim()) {
    throw new Error('Заголовок обязателен');
  }
  if (!data.ownerId) {
    throw new Error('Не указан владелец');
  }
  const tags = Array.isArray(data.tags)
    ? [...new Set(data.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean))]
    : [];

  return {
    title: data.title.trim(),
    content: data.content ? String(data.content) : '',
    tags,
    isArchived: Boolean(data.isArchived),
    ownerId: data.ownerId,
  };
}

describe('Модель заметки', () => {
  it('успешно создаёт заметку с валидными полями', () => {
    const note = createNoteModel({ title: 'План спринта', content: 'Задачи', ownerId: 1 });
    assert.equal(note.title, 'План спринта');
    assert.equal(note.content, 'Задачи');
  });

  it('отклоняет заметку без заголовка', () => {
    assert.throws(() => createNoteModel({ title: '   ', ownerId: 1 }), /Заголовок обязателен/);
  });

  it('отклоняет заметку без владельца (ownerId)', () => {
    assert.throws(() => createNoteModel({ title: 'Тест' }), /Не указан владелец/);
  });

  it('нормализует теги (убирает пробелы, дубликаты и приводит к нижнему регистру)', () => {
    const note = createNoteModel({
      title: 'Теги',
      ownerId: 1,
      tags: [' Work ', 'work', 'Study', ''],
    });
    assert.deepEqual(note.tags, ['work', 'study']);
  });

  it('устанавливает пустой массив тегов, если они не переданы', () => {
    const note = createNoteModel({ title: 'Без тегов', ownerId: 1 });
    assert.deepEqual(note.tags, []);
  });

  it('устанавливает isArchived = false по умолчанию', () => {
    const note = createNoteModel({ title: 'Активная', ownerId: 1 });
    assert.equal(note.isArchived, false);
  });

  it('сохраняет флаг архивации isArchived = true', () => {
    const note = createNoteModel({ title: 'В архив', ownerId: 1, isArchived: true });
    assert.equal(note.isArchived, true);
  });
});