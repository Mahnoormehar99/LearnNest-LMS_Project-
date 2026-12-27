'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import Spinner from '@/components/Spinner';
import Alert from '@/components/Alert';
import Modal from '@/components/Modal';

const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200';

const TYPE_LABELS = {
  pdf: 'PDF',
  document: 'Document',
  video: 'Video',
  link: 'Link',
  other: 'Other',
};

function ResourceForm({ courseId, resource, onSaved, onCancel }) {
  const isEdit = Boolean(resource);
  const [form, setForm] = useState({
    title: resource?.title || '',
    url: resource?.url || '',
    description: resource?.description || '',
    type: resource?.type || '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = { ...form };
      if (!payload.type) delete payload.type; // let the server detect the type
      if (isEdit) await api.put(`/resources/${resource.id}`, payload);
      else await api.post(`/courses/${courseId}/resources`, payload);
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
        <input required value={form.title} onChange={update('title')} className={inputClass} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Link (URL)</label>
        <input
          required
          value={form.url}
          onChange={update('url')}
          className={inputClass}
          placeholder="https://drive.google.com/..."
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Description</label>
        <input value={form.description} onChange={update('description')} className={inputClass} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Type</label>
        <select value={form.type} onChange={update('type')} className={inputClass}>
          <option value="">Detect automatically</option>
          {Object.entries(TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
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
          {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Add resource'}
        </button>
      </div>
    </form>
  );
}

export default function ResourcesTab({ course, canManage }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await api.get(`/courses/${course.id}/resources`);
      setItems(data.resources);
    } catch (err) {
      setError(err.message);
    }
  }, [course.id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (item) => {
    if (!confirm(`Delete "${item.title}"?`)) return;
    try {
      await api.delete(`/resources/${item.id}`);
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
            + Add resource
          </button>
        </div>
      )}

      <Alert>{error}</Alert>
      {!items && !error && <Spinner />}

      {items && items.length === 0 && (
        <div className="rounded-xl bg-white p-8 text-center text-slate-500 shadow-sm">
          No resources shared yet.
        </div>
      )}

      <div className="space-y-3">
        {items?.map((r) => (
          <div key={r.id} className="flex items-start justify-between gap-3 rounded-xl bg-white p-5 shadow-sm">
            <div className="min-w-0">
              <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                {TYPE_LABELS[r.type] || 'Link'}
              </span>
              <h3 className="mt-1 font-semibold">{r.title}</h3>
              {r.description && <p className="text-sm text-slate-600">{r.description}</p>}
              <a
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-block break-all text-sm font-medium text-indigo-600 hover:underline"
              >
                Open link ↗
              </a>
            </div>
            {canManage && (
              <div className="flex shrink-0 gap-3">
                <button
                  onClick={() => setEditing(r)}
                  className="text-sm font-medium text-indigo-600 hover:underline"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(r)}
                  className="text-sm font-medium text-rose-600 hover:underline"
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {editing && (
        <Modal
          title={editing === 'new' ? 'Add resource' : 'Edit resource'}
          onClose={() => setEditing(null)}
        >
          <ResourceForm
            courseId={course.id}
            resource={editing === 'new' ? null : editing}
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
