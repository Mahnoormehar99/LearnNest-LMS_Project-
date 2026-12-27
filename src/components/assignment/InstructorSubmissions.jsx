'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, downloadFile } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import Spinner from '@/components/Spinner';
import Alert from '@/components/Alert';
import Modal from '@/components/Modal';
import StatusBadge from '@/components/StatusBadge';

const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200';

function GradeForm({ submission, maxMarks, onSaved, onCancel }) {
  const [grade, setGrade] = useState(submission.grade ?? '');
  const [feedback, setFeedback] = useState(submission.feedback || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.put(`/submissions/${submission.id}/grade`, {
        grade: Number(grade),
        feedback,
      });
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
      <p className="text-sm text-slate-600">
        {submission.studentName} · {submission.originalName}
      </p>
      <div>
        <label className="mb-1 block text-sm font-medium">Grade (out of {maxMarks})</label>
        <input
          type="number"
          required
          min="0"
          max={maxMarks}
          step="any"
          value={grade}
          onChange={(e) => setGrade(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Feedback</label>
        <textarea
          rows={4}
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          className={inputClass}
          placeholder="Write feedback for the student (optional)"
        />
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
          {saving ? 'Saving...' : 'Save grade'}
        </button>
      </div>
    </form>
  );
}

export default function InstructorSubmissions({ assignment }) {
  const [submissions, setSubmissions] = useState(null);
  const [error, setError] = useState('');
  const [grading, setGrading] = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await api.get(`/assignments/${assignment.id}/submissions`);
      setSubmissions(data.submissions);
    } catch (err) {
      setError(err.message);
    }
  }, [assignment.id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDownload = async (s) => {
    try {
      await downloadFile(`/submissions/${s.id}/download`, s.originalName);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="rounded-xl bg-white p-5 shadow-sm">
      <h2 className="mb-4 font-semibold">
        Submissions {submissions && <span className="text-slate-400">({submissions.length})</span>}
      </h2>
      <Alert>{error}</Alert>
      {!submissions && !error && <Spinner />}

      {submissions && submissions.length === 0 && (
        <p className="text-sm text-slate-400">No student has submitted yet.</p>
      )}

      {submissions && submissions.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-4 font-medium">Student</th>
                <th className="py-2 pr-4 font-medium">Submitted</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 pr-4 font-medium">Grade</th>
                <th className="py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {submissions.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 pr-4">
                    <p className="font-medium">{s.studentName}</p>
                    <p className="text-xs text-slate-500">{s.studentEmail}</p>
                  </td>
                  <td className="py-3 pr-4 text-slate-600">
                    {formatDateTime(s.submittedAt)}
                    {s.isLate && <span className="ml-2 text-xs text-rose-600">Late</span>}
                  </td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="py-3 pr-4 font-medium">
                    {s.status === 'graded' ? `${s.grade}/${assignment.maxMarks}` : '-'}
                  </td>
                  <td className="py-3">
                    <div className="flex gap-3">
                      <button
                        onClick={() => handleDownload(s)}
                        className="font-medium text-slate-700 hover:underline"
                      >
                        Download
                      </button>
                      <button
                        onClick={() => setGrading(s)}
                        className="font-medium text-indigo-600 hover:underline"
                      >
                        {s.status === 'graded' ? 'Regrade' : 'Grade'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {grading && (
        <Modal title="Grade submission" onClose={() => setGrading(null)}>
          <GradeForm
            submission={grading}
            maxMarks={assignment.maxMarks}
            onSaved={() => {
              setGrading(null);
              load();
            }}
            onCancel={() => setGrading(null)}
          />
        </Modal>
      )}
    </div>
  );
}
