'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import Spinner from '@/components/Spinner';
import Alert from '@/components/Alert';
import Modal from '@/components/Modal';

const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200';

const STATUS_STYLES = {
  submitted: 'bg-blue-100 text-blue-700',
  graded: 'bg-emerald-100 text-emerald-700',
};

function AssignmentForm({ courseId, assignment, onSaved, onCancel }) {
  const isEdit = Boolean(assignment);
  const [form, setForm] = useState({
    title: assignment?.title || '',
    description: assignment?.description || '',
    // datetime-local needs the format YYYY-MM-DDTHH:mm in local time
    dueDate: assignment
      ? new Date(new Date(assignment.dueDate).getTime() - new Date().getTimezoneOffset() * 60000)
          .toISOString()
          .slice(0, 16)
      : '',
    maxMarks: assignment?.maxMarks ?? 100,
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        description: form.description,
        dueDate: new Date(form.dueDate).toISOString(),
        maxMarks: Number(form.maxMarks),
      };
      if (isEdit) await api.put(`/assignments/${assignment.id}`, payload);
      else await api.post(`/courses/${courseId}/assignments`, payload);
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
        <label className="mb-1 block text-sm font-medium">Description</label>
        <textarea rows={3} value={form.description} onChange={update('description')} className={inputClass} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-sm font-medium">Due date</label>
          <input
            type="datetime-local"
            required
            value={form.dueDate}
            onChange={update('dueDate')}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Max marks</label>
          <input
            type="number"
            min="1"
            required
            value={form.maxMarks}
            onChange={update('maxMarks')}
            className={inputClass}
          />
        </div>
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
          {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create assignment'}
        </button>
      </div>
    </form>
  );
}

export default function AssignmentsTab({ course, canManage }) {
  const [assignments, setAssignments] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | assignment object

  const load = useCallback(async () => {
    try {
      const data = await api.get(`/courses/${course.id}/assignments`);
      setAssignments(data.assignments);
    } catch (err) {
      setError(err.message);
    }
  }, [course.id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (assignment) => {
    if (!confirm(`Delete "${assignment.title}" and all its submissions?`)) return;
    try {
      await api.delete(`/assignments/${assignment.id}`);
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
            + New assignment
          </button>
        </div>
      )}

      <Alert>{error}</Alert>
      {!assignments && !error && <Spinner />}

      {assignments && assignments.length === 0 && (
        <div className="rounded-xl bg-white p-8 text-center text-slate-500 shadow-sm">
          No assignments yet.
        </div>
      )}

      <div className="space-y-3">
        {assignments?.map((a) => {
          const overdue = new Date(a.dueDate) < new Date();
          return (
            <div key={a.id} className="rounded-xl bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{a.title}</h3>
                  {a.description && <p className="mt-1 text-sm text-slate-600">{a.description}</p>}
                  <p className="mt-2 text-xs text-slate-500">
                    Due {formatDateTime(a.dueDate)} · {a.maxMarks} marks
                    {overdue && <span className="ml-2 text-rose-600">(deadline passed)</span>}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <Link
                    href={`/assignments/${a.id}`}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700"
                  >
                    {canManage ? 'Submissions' : a.mySubmission ? 'View' : 'Submit'}
                  </Link>

                  {/* Student: status of own submission */}
                  {!canManage && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        a.mySubmission
                          ? STATUS_STYLES[a.mySubmission.status]
                          : overdue
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {a.mySubmission
                        ? a.mySubmission.status === 'graded'
                          ? `Graded: ${a.mySubmission.grade}/${a.maxMarks}`
                          : 'Submitted'
                        : overdue
                        ? 'Overdue'
                        : 'Not submitted'}
                    </span>
                  )}

                  {/* Instructor: how many students have submitted */}
                  {canManage && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                      {a.submissionCount} submission{a.submissionCount === 1 ? '' : 's'}
                    </span>
                  )}

                  {canManage && (
                    <div className="flex gap-2">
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
            </div>
          );
        })}
      </div>

      {editing && (
        <Modal
          title={editing === 'new' ? 'New assignment' : 'Edit assignment'}
          onClose={() => setEditing(null)}
        >
          <AssignmentForm
            courseId={course.id}
            assignment={editing === 'new' ? null : editing}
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
