'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import Spinner from '@/components/Spinner';
import Alert from '@/components/Alert';
import Modal from '@/components/Modal';

const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200';

function AnnouncementForm({ courseId, announcement, onSaved, onCancel }) {
  const isEdit = Boolean(announcement);
  const [form, setForm] = useState({
    title: announcement?.title || '',
    message: announcement?.message || '',
    pinned: announcement?.pinned || false,
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (isEdit) await api.put(`/announcements/${announcement.id}`, form);
      else await api.post(`/courses/${courseId}/announcements`, form);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Alert>{error}</Alert>
      <div>
        <label className="mb-1 block text-sm font-medium">Title</label>
        <input
          required
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className={inputClass}
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Message</label>
        <textarea
          required
          rows={4}
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          className={inputClass}
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={form.pinned}
          onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
        />
        Pin this announcement to the top
      </label>
      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Post announcement'}
        </button>
      </div>
    </form>
  );
}

export default function AnnouncementsTab({ course, canManage }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await api.get(`/courses/${course.id}/announcements`);
      setItems(data.announcements);
    } catch (err) {
      setError(err.message);
    }
  }, [course.id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (item) => {
    if (!confirm('Delete this announcement?')) return;
    try {
      await api.delete(`/announcements/${item.id}`);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      {canManage && (
        <div className="mb-4 flex justify-end">
          <button
            onClick={() => setEditing('new')}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            + New announcement
          </button>
        </div>
      )}

      <Alert>{error}</Alert>
      {!items && !error && <Spinner />}

      {items && items.length === 0 && (
        <div className="rounded-xl bg-white p-8 text-center text-slate-500 shadow-sm">
          No announcements yet.
        </div>
      )}

      <div className="space-y-3">
        {items?.map((a) => (
          <div
            key={a.id}
            className={`rounded-xl bg-white p-5 shadow-sm ${a.pinned ? 'border-l-4 border-amber-400' : ''}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold">
                  {a.pinned && <span className="mr-2 text-amber-500">📌</span>}
                  {a.title}
                </h3>
                <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{a.message}</p>
                <p className="mt-2 text-xs text-slate-500">
                  {a.authorName} · {formatDateTime(a.createdAt)}
                </p>
              </div>
              {canManage && (
                <div className="flex shrink-0 gap-3">
                  <button
                    onClick={() => setEditing(a)}
                    className="text-sm font-medium text-indigo-600 hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(a)}
                    className="text-sm font-medium text-rose-600 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <Modal
          title={editing === 'new' ? 'New announcement' : 'Edit announcement'}
          onClose={() => setEditing(null)}
        >
          <AnnouncementForm
            courseId={course.id}
            announcement={editing === 'new' ? null : editing}
            onSaved={() => {
              setEditing(null);
              load();
            }}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
    </div>
  );
}
