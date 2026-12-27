'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import Spinner from '@/components/Spinner';
import Alert from '@/components/Alert';
import StatCard from '@/components/StatCard';
import ProgressBar from '@/components/ProgressBar';
import AssignmentStatusTable from '@/components/AssignmentStatusTable';

const gradeText = (value) => (value === null ? 'N/A' : `${value}%`);

export default function ProgressTab({ course, canManage }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/progress/courses/${course.id}`)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [course.id]);

  if (error) return <Alert>{error}</Alert>;
  if (!data) return <Spinner />;

  // ---------- Instructor / admin: class overview ----------
  if (canManage) {
    const { summary, students } = data;
    return (
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Students" value={summary.totalStudents} />
          <StatCard label="Assignments" value={summary.totalAssignments} tone="amber" />
          <StatCard
            label="Average completion"
            value={summary.averageCompletion === null ? 'N/A' : `${summary.averageCompletion}%`}
            tone="emerald"
          />
          <StatCard label="Average grade" value={gradeText(summary.averageGrade)} tone="rose" />
        </div>

        {students.length === 0 ? (
          <div className="rounded-xl bg-white p-8 text-center text-slate-500 shadow-sm">
            No students enrolled yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Student</th>
                  <th className="px-5 py-3 font-medium">Completion</th>
                  <th className="px-5 py-3 font-medium">Submitted</th>
                  <th className="px-5 py-3 font-medium">Graded</th>
                  <th className="px-5 py-3 font-medium">Overdue</th>
                  <th className="px-5 py-3 font-medium">Average</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s) => (
                  <tr key={s.student.id}>
                    <td className="px-5 py-3">
                      <p className="font-medium">{s.student.name}</p>
                      <p className="text-xs text-slate-500">{s.student.email}</p>
                    </td>
                    <td className="min-w-[160px] px-5 py-3">
                      <div className="flex items-center gap-2">
                        <ProgressBar value={s.completionPercentage} />
                        <span className="w-10 text-xs text-slate-600">{s.completionPercentage}%</span>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      {s.submittedCount}/{s.totalAssignments}
                    </td>
                    <td className="px-5 py-3">{s.gradedCount}</td>
                    <td className={`px-5 py-3 ${s.overdueCount ? 'font-medium text-rose-600' : ''}`}>
                      {s.overdueCount}
                    </td>
                    <td className="px-5 py-3 font-medium">{gradeText(s.averagePercentage)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // ---------- Student: own progress in this course ----------
  const p = data.progress;
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Completion" value={`${p.completionPercentage}%`} tone="emerald" />
        <StatCard label="Submitted" value={`${p.submittedCount}/${p.totalAssignments}`} />
        <StatCard label="Average grade" value={gradeText(p.averagePercentage)} tone="amber" />
        <StatCard label="Overdue" value={p.overdueCount} tone="rose" />
      </div>
      <div className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-semibold">Assignments</h2>
        <AssignmentStatusTable items={p.assignments} />
      </div>
    </div>
  );
}
