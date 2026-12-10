import React, { useState, useEffect } from 'react';
import './mobile.css';
import { useNotesLogic } from '../hooks/useNotesLogic';
import { Notification } from './Notification';
import { NoteStats } from './NoteStats';
import { NoteSearch } from './NoteSearch';
import { NoteCard } from './NoteCard';
import { NoteEditor } from './NoteEditor';
import { NoteActions } from './NoteActions';
import { NotePresence } from './NotePresence';
import { ShareDialog } from './ShareDialog';
import { CommentThread } from './CommentThread';

export function NoteList() {
  const {
    notes,
    selectedNote,
    selectedNoteId,
    isCreatingNew,
    isLoading,
    startCreate,
    selectNote,
    handleSave,
    handleDelete,
    handleToggleArchive,
    form,
    filter,
    notification,
    live,
    notify,
    handleLeave, 
    shareVersion, 
    setNoteShared
  } = useNotesLogic();

  const [listOpen, setListOpen] = useState(false); // мобильная панель списка
  const pickNote = (...a) => { selectNote(...a); setListOpen(false); };
  const createNote = () => { startCreate(); setListOpen(false); };

  const permission = selectedNote?.permission || 'owner';
  const readOnly = permission === 'read';
  const isOwner = permission === 'owner';
  const isSharedNote = !!selectedNote && (!isOwner || !!selectedNote.isShared);

  const onTitle = (v) => { form.setTitle(v); live.sendEdit({ title: v }); live.sendTyping(); };
  const onContent = (v) => { form.setContent(v); live.sendEdit({ content: v }); live.sendTyping();};
  const onTags = (v) => { form.setTags(v); live.sendEdit({ tags: v }); live.sendTyping();};

  useEffect(() => {
    let t;
    const onScroll = () => {
      document.documentElement.classList.add('scrolling');
      clearTimeout(t);
      t = setTimeout(() => document.documentElement.classList.remove('scrolling'), 700);
    };
      window.addEventListener('scroll', onScroll, { passive: true });
      return () => { window.removeEventListener('scroll', onScroll); clearTimeout(t); };
  }, []);

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', marginTop: '100px', color: '#666' }}>
        Загрузка...
      </div>
    );
  }
  
  const isArchived = selectedNote ? selectedNote.isArchived : false;

  return (
    <div className="nl-root" style={{ maxWidth: '1100px', margin: '30px auto', padding: '0 20px', fontFamily: 'sans-serif', position: 'relative' }}>
      <Notification text={notification.text} isError={notification.isError} />

      <div className="nl-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '40px', alignItems: 'start' }}>
        
        <div>
          <div className="nl-top">
          <NoteStats
            total={notes.length}
            active={notes.filter(n => !n.isArchived).length}
            archived={notes.filter(n => n.isArchived).length}
            foreign={notes.filter(n => n.permission && n.permission !== 'owner').length}
            mine={notes.filter(n => (!n.permission || n.permission === 'owner') && n.isShared).length}
          />

          <NoteSearch
            searchQuery={filter.searchQuery}
            onSearchChange={filter.setSearchQuery}
            selectedTag={filter.selectedTag}
            onTagChange={filter.setSelectedTag}
            availableTags={filter.availableTags}
            showOnlyArchived={filter.showOnlyArchived}
            onToggleArchived={() => filter.setShowOnlyArchived(prev => !prev)}
            showForeign={filter.showForeign}
            onToggleForeign={() => filter.setShowForeign(prev => !prev)}
            showMine={filter.showMine}
            onToggleMine={() => filter.setShowMine(prev => !prev)}
            people={filter.people}
            selectedPeople={filter.activePeople}
            onTogglePerson={filter.togglePerson}
            onClearPeople={filter.clearPeople}
          />
          </div>

          <button className="nl-tab" onClick={() => setListOpen(true)}>
            Заметки ({filter.filteredNotes.length})
          </button>
          <div className={'nl-backdrop' + (listOpen ? ' open' : '')} onClick={() => setListOpen(false)} />

          <div className={'nl-list' + (listOpen ? ' open' : '')}>
          <div className="nl-list-head">
            <span>Заметки</span>
            <button onClick={() => setListOpen(false)} aria-label="Свернуть">✕</button>
          </div>
          <div className="nl-cards" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {filter.filteredNotes.length === 0 ? (
              <p style={{ fontSize: '13px', color: '#888' }}>
                {filter.showOnlyArchived ? 'Архивированных заметок нет' : 'Заметки не найдены'}
              </p>
            ) : (
              filter.filteredNotes.map(note => (
                <NoteCard
                  key={note.id}
                  note={note}
                  isSelected={note.id === selectedNoteId && !isCreatingNew}
                  onSelect={pickNote}
                />
              ))
            )}
          </div>
          </div>
        </div>

        <div>
          <div className="nl-newbtn" style={{ height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', marginBottom: '15px' }}>
            <button
              onClick={createNote}
              style={{
                background: 'none',
                border: 'none',
                color: '#0066cc',
                fontSize: '14px',
                fontWeight: 'bold',
                cursor: 'pointer',
                padding: '0',
                textDecoration: 'underline',
                lineHeight: '1'
              }}
            >
              + Новая заметка
            </button>
          </div>

          <div className="nl-spacer" style={{ height: '30px', marginBottom: '15px' }} />

          {(selectedNote || isCreatingNew) ? (
            <div className="nl-edit" style={{ display: 'grid', gridTemplateColumns: '1fr 180px', gap: '20px', alignItems: 'start' }}>
              <div className="nl-editcol">
                {isSharedNote && (
                  <NotePresence online={live.online} typingUsers={live.typingUsers} />
                )}
                <NoteEditor
                  title={form.title}
                  setTitle={onTitle}
                  content={form.content}
                  setContent={onContent}
                  tags={form.tags}
                  setTags={onTags}
                  isArchived={isArchived || readOnly}
                />
              </div>

              <div className="nl-actions" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <NoteActions
                  isArchived={isArchived}
                  isCreatingNew={isCreatingNew}
                  readOnly={readOnly}
                  isOwner={isOwner}
                  onSave={handleSave}
                  onToggleArchive={handleToggleArchive}
                  onDelete={handleDelete}
                  onLeave={handleLeave}
                />
                {isOwner && !isCreatingNew && selectedNote && typeof selectedNote.id === 'number' && (
                  <ShareDialog
                    noteId={selectedNote.id}
                    online={live.online}
                    refreshKey={shareVersion}
                    onMessage={notify}
                    onSharesChange={setNoteShared}
                  />
                )}
              </div>
              {selectedNote && !isCreatingNew && typeof selectedNote.id === 'number' && (
                <CommentThread noteId={selectedNote.id} isOwner={isOwner} />
              )}
            </div>
          ) : (
            <div style={{ color: '#aaa', textAlign: 'center', marginTop: '60px', fontSize: '14px' }}>
               Выберите заметку (кнопка слева) или нажмите «+ Новая заметка»
            </div>
          )}
        </div>

      </div>
    </div>
  );
}