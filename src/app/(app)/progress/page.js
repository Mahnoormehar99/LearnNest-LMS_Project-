'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import Spinner from '@/components/Spinner';
import Alert from '@/components/Alert';
import StatCard from '@/components/StatCard';
import ProgressBar from '@/components/ProgressBar';
import AssignmentStatusTable from '@/components/AssignmentStatusTable';

export default function MyProgressPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user.role !== 'student') return;
    api
      .get('/progress/me')
      .then(setData)
      .catch((err) => setError(err.message));
  }, [user.role]);

  if (user.role !== 'student') {
    return (
      <p className="text-slate-500">
        This page is for students. Instructors can see class progress inside each course.
      </p>
    );
  }

  if (error) return <Alert>{error}</Alert>;
  if (!data) return <Spinner />;

  const { overall, courses } = data;

  return (
    <div>
      <h1 className="text-2xl font-bold">My Progress</h1>
      <p className="mb-6 text-sm text-slate-500">Your completion and grades in every course.</p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Overall completion" value={`${overall.completionPercentage}%`} tone="emerald" />
        <StatCard label="Submitted" value={`${overall.submittedCount}/${overall.totalAssignments}`} />
        <StatCard
          label="Average grade"
          value={overall.averagePercentage === null ? 'N/A' : `${overall.averagePercentage}%`}
          tone="amber"
        />
        <StatCard label="Overdue" value={overall.overdueCount} tone="rose" />
      </div>

      {courses.length === 0 ? (
        <div className="mt-6 rounded-xl bg-white p-10 text-center text-slate-500 shadow-sm">
          You are not enrolled in any course yet.{' '}
          <Link href="/courses" className="font-medium text-indigo-600 hover:underline">
            Browse courses
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {courses.map((c) => (
            <div key={c.course.id} className="rounded-xl bg-white p-5 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="rounded bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                    {c.course.code}
                  </span>
                  <Link
                    href={`/courses/${c.course.id}`}
                    className="ml-2 font-semibold hover:underline"
                  >
                    {c.course.title}
                  </Link>
                </div>
                <p className="text-sm text-slate-500">
                  Grade: {c.averagePercentage === null ? 'N/A' : `${c.averagePercentage}%`}
                </p>
              </div>

              <div className="mb-4 flex items-center gap-3">
                <ProgressBar value={c.completionPercentage} />
                <span className="w-24 text-right text-sm text-slate-600">
                  {c.completionPercentage}% done
                </span>
              </div>

              <AssignmentStatusTable items={c.assignments} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
