'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, downloadFile } from '@/lib/api';
import { formatDateTime, formatSize } from '@/lib/format';
import Spinner from '@/components/Spinner';
import Alert from '@/components/Alert';
import StatusBadge from '@/components/StatusBadge';

export default function StudentSubmission({ assignment }) {
  const [submission, setSubmission] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [file, setFile] = useState(null);
  const [inputKey, setInputKey] = useState(0); // changing the key clears the file input
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await api.get(`/assignments/${assignment.id}/my-submission`);
      setSubmission(data.submission);
    } catch (err) {
      // 404 simply means "not submitted yet"
      if (err.status === 404) setSubmission(null);
      else setError(err.message);
    } finally {
      setLoaded(true);
    }
  }, [assignment.id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return setError('Please choose a file first');

    setError('');
    setSuccess('');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file); // the field name must be exactly "file"
      await api.upload(`/assignments/${assignment.id}/submissions`, formData);
      setSuccess(submission ? 'Submission replaced successfully.' : 'Assignment submitted successfully.');
      setFile(null);
      setInputKey((k) => k + 1);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async () => {
    try {
      await downloadFile(`/submissions/${submission.id}/download`, submission.originalName);
    } catch (err) {
      setError(err.message);
    }
  };

  if (!loaded) return <Spinner />;

  const graded = submission?.status === 'graded';
  const pastDue = new Date(assignment.dueDate) < new Date();

  return (
    <div className="rounded-xl bg-white p-5 shadow-sm">
      <h2 className="mb-4 font-semibold">Your submission</h2>
      <Alert>{error}</Alert>
      <Alert type="success">{success}</Alert>

      {submission && (
        <div className="mb-5 rounded-lg border border-slate-200 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={submission.status} />
            {submission.isLate && (
              <span className="rounded bg-rose-100 px-1.5 py-0.5 text-xs text-rose-700">Late</span>
            )}
          </div>
          <p className="mt-3 text-sm font-medium">{submission.originalName}</p>
          <p className="text-xs text-slate-500">
            {formatSize(submission.size)} · submitted {formatDateTime(submission.submittedAt)}
          </p>
          <button
            onClick={handleDownload}
            className="mt-2 text-sm font-medium text-indigo-600 hover:underline"
          >
            Download my file
          </button>

          {graded && (
            <div className="mt-4 rounded-lg bg-emerald-50 p-4">
              <p className="text-sm text-emerald-800">
                Grade:{' '}
                <span className="text-xl font-bold">
                  {submission.grade}/{assignment.maxMarks}
                </span>
              </p>
              {submission.feedback && (
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                  <span className="font-medium">Feedback:</span> {submission.feedback}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {graded ? (
        <p className="text-sm text-slate-500">
          This submission is graded, so it can no longer be changed.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          {pastDue && (
            <p className="text-sm text-rose-600">
              The deadline has passed. Your submission will be marked as late.
            </p>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium">
              {submission ? 'Replace your file' : 'Choose a file'}
            </label>
            <input
              key={inputKey}
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.zip,.png,.jpg,.jpeg"
              onChange={(e) => setFile(e.target.files[0] || null)}
              className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
            />
            <p className="mt-1 text-xs text-slate-500">
              Allowed: PDF, Word, PowerPoint, TXT, ZIP, PNG, JPG. Maximum 10 MB.
            </p>
          </div>
          <button
            type="submit"
            disabled={uploading || !file}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {uploading ? 'Uploading...' : submission ? 'Replace submission' : 'Submit assignment'}
          </button>
        </form>
      )}
    </div>
  );
}
