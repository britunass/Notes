import { useState, useEffect, useCallback, useMemo } from 'react';
import api from '../api';
import { socket } from '../socket';

function readMe() {
  try {
    const token = localStorage.getItem('token');
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return { id: payload.id, email: payload.email };
  } catch {
    return { id: null, email: null };
  }
}

export function useComments(noteId) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const me = useMemo(readMe, []);

  useEffect(() => {
    setItems([]);
    setError('');
    if (!noteId) return;
    let cancelled = false;
    setLoading(true);
    api.get(`/notes/${noteId}/comments`)
      .then(r => { if (!cancelled) setItems(r.data); })
      .catch(e => { if (!cancelled) setError(e.response?.data?.error || 'Не удалось загрузить комментарии'); })
      .finally(() => { if (!cancelled) setLoading(false); });

    const onAdded = (c) => {
      if (c.noteId !== noteId) return;
      setItems(prev => (prev.some(x => x.id === c.id) ? prev : [...prev, c]));
    };
    const onDeleted = ({ noteId: id, removed, softDeleted }) => {
      if (id !== noteId) return;
      setItems(prev => prev
        .filter(x => !removed.includes(x.id))
        .map(x => (x.id === softDeleted ? { ...x, isDeleted: true, text: '' } : x)));
    };
    socket.on('comment:added', onAdded);
    socket.on('comment:deleted', onDeleted);
    return () => {
      cancelled = true;
      socket.off('comment:added', onAdded);
      socket.off('comment:deleted', onDeleted);
    };
  }, [noteId]);

  const add = useCallback(async (text, parentId = null) => {
    const { data } = await api.post(`/notes/${noteId}/comments`, { text, parentId });
    setItems(prev => (prev.some(x => x.id === data.id) ? prev : [...prev, data]));
  }, [noteId]);

  const remove = useCallback(async (commentId) => {
    const { data } = await api.delete(`/notes/${noteId}/comments/${commentId}`);
    setItems(prev => prev
      .filter(x => !data.removed.includes(x.id))
      .map(x => (x.id === data.softDeleted ? { ...x, isDeleted: true, text: '' } : x)));
  }, [noteId]);

  const tree = useMemo(() => {
    const map = new Map(items.map(c => [c.id, { ...c, replies: [] }]));
    const roots = [];
    map.forEach(c => {
      const parent = c.parentId && map.get(c.parentId);
      (parent ? parent.replies : roots).push(c);
    });
    return roots;
  }, [items]);

  return { tree, count: items.length, loading, error, add, remove, me };
}