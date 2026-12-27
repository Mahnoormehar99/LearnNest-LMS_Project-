'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import Spinner from '@/components/Spinner';
import Alert from '@/components/Alert';

export default function StudentsTab({ course }) {
  const [students, setStudents] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/courses/${course.id}/students`)
      .then((res) => setStudents(res.students))
      .catch((err) => setError(err.message));
  }, [course.id]);

  return (
    <div>
      <Alert>{error}</Alert>
      {!students && !error && <Spinner />}

      {students && students.length === 0 && (
        <div className="rounded-xl bg-white p-8 text-center text-slate-500 shadow-sm">
          No students enrolled yet.
        </div>
      )}

      {students && students.length > 0 && (
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Email</th>
                <th className="px-5 py-3 font-medium">Enrolled on</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => (
                <tr key={s.id}>
                  <td className="px-5 py-3 font-medium">{s.name}</td>
                  <td className="px-5 py-3 text-slate-600">{s.email}</td>
                  <td className="px-5 py-3 text-slate-600">{formatDate(s.enrolledAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
