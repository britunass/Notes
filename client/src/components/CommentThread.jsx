import React, { useState, useRef, useEffect } from 'react';
import { useComments } from '../hooks/useComments';
import { glass } from './glass';

const MAX_LEN = 1000;
const MAX_INDENT_LEVEL = 3;

function CommentForm({ onSubmit, placeholder, autoFocus, onCancel }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async () => {
    if (busy) return;
    const t = text.trim();
    if (!t) { setErr('Введите текст'); return; }
    setBusy(true);
    setErr('');
    try {
      await onSubmit(t);
      setText('');
      onCancel?.();
    } catch (e) {
      setErr(e.response?.data?.error || 'Не удалось отправить');
    } finally {
      setBusy(false);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div style={{ marginTop: '6px' }}>
      <textarea
        className="cm-input"
        value={text}
        autoFocus={autoFocus}
        maxLength={MAX_LEN}
        placeholder={placeholder}
        onChange={e => { setText(e.target.value); if (err) setErr(''); }}
        onKeyDown={onKeyDown}
        rows={2}
      />
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '6px', flexWrap: 'wrap' }}>
        <button onClick={submit} disabled={busy} className="cm-send">Отправить</button>
        {onCancel && <button onClick={onCancel} style={btn('#6c757d')}>Отмена</button>}
        <span style={{ fontSize: '11px', color: '#888' }}>{text.length}/{MAX_LEN} · Enter — отправить, Shift+Enter — новая строка</span>
        {err && <span style={{ fontSize: '12px', color: '#dc3545' }}>{err}</span>}
      </div>
    </div>
  );
}

const btn = (bg) => ({
  background: bg, color: '#fff', border: 'none', borderRadius: '4px',
  padding: '4px 10px', fontSize: '12px', cursor: 'pointer'
});

function CommentItem({ c, level, me, isOwner, onReply, onRemove }) {
  const [replying, setReplying] = useState(false);
  const canDelete = !c.isDeleted && (c.authorId === me.id || isOwner);

  return (
    <div style={{ marginTop: '10px' }}>
      <div style={{ borderLeft: '2px solid #bbb', paddingLeft: '8px', minWidth: 0 }}>
        <div style={{ fontSize: '11px', color: '#888' }}>
          <b>{c.authorEmail}</b> · {new Date(c.createdAt).toLocaleString()}
        </div>
        <div style={{ fontSize: '13px', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', marginTop: '2px',
                      fontStyle: c.isDeleted ? 'italic' : 'normal', color: c.isDeleted ? '#999' : 'inherit' }}>
          {c.isDeleted ? 'Комментарий удалён' : c.text}
        </div>
        <div style={{ display: 'flex', gap: '12px', marginTop: '3px' }}>
          {!c.isDeleted && (
            <button onClick={() => setReplying(v => !v)} style={link}>Ответить</button>
          )}
          {canDelete && (
            <button onClick={() => onRemove(c.id)} style={{ ...link, color: '#dc3545' }}>Удалить</button>
          )}
        </div>
        {replying && (
          <CommentForm
            autoFocus
            placeholder={`Ответ для ${c.authorEmail}`}
            onSubmit={(t) => onReply(t, c.id)}
            onCancel={() => setReplying(false)}
          />
        )}
      </div>

      {c.replies.length > 0 && (
        <div style={{ marginLeft: level < MAX_INDENT_LEVEL ? '16px' : '0' }}>
          {c.replies.map(r => (
            <CommentItem key={r.id} c={r} level={level + 1} me={me} isOwner={isOwner}
                         onReply={onReply} onRemove={onRemove} />
          ))}
        </div>
      )}
    </div>
  );
}

const link = {
  background: 'none', border: 'none', color: '#0066cc', fontSize: '12px',
  cursor: 'pointer', padding: 0, textDecoration: 'underline'
};

const FADE = 'linear-gradient(to bottom, transparent 0, #000 18px, #000 calc(100% - 18px), transparent 100%)';
const BTN = 52;
const POS_KEY = 'commentBtnPos';

const CSS = `
.cm-scroll { scrollbar-width: thin; scrollbar-color: transparent transparent; }
.cm-scroll.scrolling { scrollbar-color: rgba(128,128,128,.55) transparent; }
.cm-scroll::-webkit-scrollbar { width: 4px; }
.cm-scroll::-webkit-scrollbar-track, .cm-scroll::-webkit-scrollbar-button { background: transparent; display: none; }
.cm-scroll::-webkit-scrollbar-thumb { background: transparent; border-radius: 4px; }
.cm-scroll.scrolling::-webkit-scrollbar-thumb { background: rgba(128,128,128,.55); }

.cm-input {
  width: 100%; box-sizing: border-box; resize: none; font: inherit; font-size: 13px; color: inherit;
  padding: 10px 12px; border-radius: 12px; outline: none;
  background: linear-gradient(135deg, rgba(99,102,241,.12), rgba(56,189,248,.10));
  border: 1px solid rgba(99,102,241,.35);
  transition: border-color .15s, box-shadow .15s;
}
.cm-input::placeholder { color: rgba(128,128,160,.9); }
.cm-input:focus { border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,.22); }
.cm-send {
  border: none; border-radius: 16px; padding: 6px 16px; font-size: 12px; font-weight: bold; color: #fff;
  cursor: pointer; background: linear-gradient(135deg, #3b82f6, #6366f1);
}
.cm-send:disabled { opacity: .6; cursor: default; }
`;

function BubbleIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 11.5a8.4 8.4 0 0 1-8.9 8.4 9 9 0 0 1-3.6-.8L3 21l1.9-4.9A8.3 8.3 0 0 1 3.5 11.5 8.5 8.5 0 0 1 12 3a8.5 8.5 0 0 1 9 8.5z" />
      <circle cx="8.5" cy="11.5" r=".9" fill="currentColor" />
      <circle cx="12" cy="11.5" r=".9" fill="currentColor" />
      <circle cx="15.5" cy="11.5" r=".9" fill="currentColor" />
    </svg>
  );
}

const clampPos = (p) => ({
  left: Math.min(Math.max(4, p.left), Math.max(4, window.innerWidth - BTN - 4)),
  top: Math.min(Math.max(4, p.top), Math.max(4, window.innerHeight - BTN - 4))
});

function loadPos() {
  try {
    const p = JSON.parse(localStorage.getItem(POS_KEY));
    if (p && Number.isFinite(p.left) && Number.isFinite(p.top)) return clampPos(p);
  } catch { }
  return null;
}

export function CommentThread({ noteId, isOwner }) {
  const { tree, count, loading, error, add, remove, me } = useComments(noteId);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const [pos, setPos] = useState(loadPos); 
  const [dragging, setDragging] = useState(false);
  const [tip, setTip] = useState(null);
  const panelRef = useRef(null);
  const listRef = useRef(null);
  const btnRef = useRef(null);
  const drag = useRef({ active: false, moved: false, sx: 0, sy: 0, left: 0, top: 0 });
  const scrollTimer = useRef(null);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [open]);
  useEffect(() => {
    if (open && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [open, count]);

  useEffect(() => {
    const onResize = () => setPos(p => (p ? clampPos(p) : p));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const onScroll = (e) => {
    const el = e.currentTarget;
    el.classList.add('scrolling');
    clearTimeout(scrollTimer.current);
    scrollTimer.current = setTimeout(() => el.classList.remove('scrolling'), 700);
  };
  useEffect(() => () => clearTimeout(scrollTimer.current), []);

  const showTip = () => {
    const r = btnRef.current.getBoundingClientRect();
    const x = Math.min(Math.max(r.left + r.width / 2, 110), window.innerWidth - 110);
    setTip(r.top > 50 ? { x, bottom: window.innerHeight - r.top + 6 } : { x, top: r.bottom + 6 });
  };

  const onPointerDown = (e) => {
    const r = btnRef.current.getBoundingClientRect();
    drag.current = { active: true, moved: false, sx: e.clientX, sy: e.clientY, left: r.left, top: r.top };
    btnRef.current.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d.active) return;
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (!d.moved && Math.hypot(dx, dy) < 5) return;
    if (!d.moved) { d.moved = true; setDragging(true); setTip(null); }
    setPos(clampPos({ left: d.left + dx, top: d.top + dy }));
  };
  const onPointerUp = (e) => {
    const d = drag.current;
    if (!d.active) return;
    d.active = false;
    setDragging(false);
    try { btnRef.current.releasePointerCapture(e.pointerId); } catch { }
    if (d.moved) {
      setPos(p => {
        if (p) { try { localStorage.setItem(POS_KEY, JSON.stringify(p)); } catch { } }
        return p;
      });
    }
  };
  const onClick = () => {
    if (drag.current.moved) { drag.current.moved = false; return; } 
    setOpen(v => !v);
  };

  const handleRemove = async (id) => {
    try { await remove(id); setMsg(''); }
    catch (e) { setMsg(e.response?.data?.error || 'Не удалось удалить'); }
  };

  return (
    <>
      <style>{CSS}</style>

      <button
        ref={btnRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={onClick}
        aria-label={open ? 'Скрыть комментарии' : 'Показать комментарии'}
        onMouseEnter={showTip}
        onMouseLeave={() => setTip(null)}
        style={{
          position: 'fixed', zIndex: 30,
          ...(pos ? { left: pos.left, top: pos.top } : { right: '18px', bottom: '18px' }),
          width: BTN + 'px', height: BTN + 'px', borderRadius: '50%', border: 'none',
          cursor: dragging ? 'grabbing' : 'grab', touchAction: 'none', userSelect: 'none',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#fff', background: open ? '#4a5568' : 'linear-gradient(135deg, #3b82f6, #6366f1)',
          boxShadow: dragging ? '0 10px 24px rgba(0,0,0,.45)' : '0 6px 18px rgba(0,0,0,.35)',
          transform: dragging ? 'scale(1.08)' : 'scale(1)',
          transition: dragging ? 'none' : 'transform .15s, background .2s, box-shadow .2s'
        }}
      >
        <BubbleIcon />
        {count > 0 && (
          <span style={{
            position: 'absolute', top: '-4px', right: '-4px', minWidth: '20px', height: '20px',
            padding: '0 5px', boxSizing: 'border-box', borderRadius: '10px', background: '#ef4444',
            color: '#fff', fontSize: '11px', fontWeight: 'bold', lineHeight: '20px', textAlign: 'center'
          }}>
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>

      {tip && !dragging && (
        <span
          style={{
            ...glass,
            position: 'fixed', left: tip.x, top: tip.top, bottom: tip.bottom,
            transform: 'translateX(-50%)', width: 'max-content', maxWidth: '220px',
            padding: '5px 10px', fontSize: '11px', lineHeight: 1.35, color: '#e0e0e0',
            fontWeight: 'normal', textAlign: 'center', whiteSpace: 'normal',
            pointerEvents: 'none', zIndex: 2000
          }}
        >
          {open ? 'Скрыть комментарии' : 'Показать комментарии'}
        </span>
      )}

      {open && (
        <div
          ref={panelRef}
          className="nl-comments"
          style={{
            gridColumn: '1 / -1', marginTop: '10px', width: '100%', minWidth: 0, boxSizing: 'border-box',
            border: '1px solid rgba(128,128,128,.35)', borderRadius: '14px', padding: '12px 14px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '15px', margin: 0 }}>Комментарии ({count})</h3>
            <button onClick={() => setOpen(false)} aria-label="Свернуть" title="Свернуть"
                    style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: '18px', color: 'inherit' }}>✕</button>
          </div>

          <div
            ref={listRef}
            className="cm-scroll"
            onScroll={onScroll}
            style={{
              maxHeight: '320px', overflowY: 'auto', overflowX: 'hidden', margin: '6px 0',
              padding: '14px 4px', WebkitMaskImage: FADE, maskImage: FADE
            }}
          >
            {loading && <p style={{ fontSize: '13px', color: '#888' }}>Загрузка...</p>}
            {error && <p style={{ fontSize: '13px', color: '#dc3545' }}>{error}</p>}
            {!loading && !error && tree.length === 0 && (
              <p style={{ fontSize: '13px', color: '#888', textAlign: 'center' }}>Комментариев пока нет</p>
            )}
            {tree.map(c => (
              <CommentItem key={c.id} c={c} level={0} me={me} isOwner={isOwner}
                           onReply={add} onRemove={handleRemove} />
            ))}
          </div>

          {msg && <div style={{ fontSize: '12px', color: '#dc3545' }}>{msg}</div>}

          <CommentForm onSubmit={(t) => add(t, null)} placeholder="Написать комментарий..." />
        </div>
      )}
    </>
  );
}