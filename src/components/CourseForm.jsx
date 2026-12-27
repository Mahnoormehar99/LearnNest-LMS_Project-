'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import Alert from '@/components/Alert';

const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200';

export default function CourseForm({ course, onSaved, onCancel }) {
  const { user } = useAuth();
  const isEdit = Boolean(course);
  const [form, setForm] = useState({
    title: course?.title || '',
    code: course?.code || '',
    description: course?.description || '',
    instructorId: '',
  });
  const [instructors, setInstructors] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const needsInstructor = user.role === 'admin' && !isEdit;

  // Admin needs a list of instructors to choose from
  useEffect(() => {
    if (!needsInstructor) return;
    api
      .get('/users/instructors')
      .then((res) => setInstructors(res.instructors))
      .catch((err) => setError(err.message));
  }, [needsInstructor]);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        code: form.code,
        description: form.description,
      };
      if (needsInstructor) payload.instructorId = form.instructorId;

      if (isEdit) await api.put(`/courses/${course.id}`, payload);
      else await api.post('/courses', payload);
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
        <label className="mb-1 block text-sm font-medium">Course title</label>
        <input required value={form.title} onChange={update('title')} className={inputClass} />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Course code</label>
        <input
          required
          value={form.code}
          onChange={update('code')}
          className={inputClass}
          placeholder="e.g. CS301"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Description</label>
        <textarea
          rows={3}
          value={form.description}
          onChange={update('description')}
          className={inputClass}
        />
      </div>

      {needsInstructor && (
        <div>
          <label className="mb-1 block text-sm font-medium">Instructor</label>
          <select
            required
            value={form.instructorId}
            onChange={update('instructorId')}
            className={inputClass}
          >
            <option value="">Select an instructor</option>
            {instructors.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name} ({i.email})
              </option>
            ))}
          </select>
        </div>
      )}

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
          {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create course'}
        </button>
      </div>
    </form>
  );
}
