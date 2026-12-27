'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatDate, formatDateTime } from '@/lib/format';
import Spinner from '@/components/Spinner';
import StatCard from '@/components/StatCard';

function Panel({ title, children }) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {children}
    </div>
  );
}

const Empty = ({ text }) => <p className="text-sm text-slate-400">{text}</p>;

function StudentDashboard({ data }) {
  const { overall } = data;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Enrolled courses" value={data.enrolledCourses} />
        <StatCard label="Completion" value={`${overall.completionPercentage}%`} tone="emerald" />
        <StatCard
          label="Average grade"
          value={overall.averagePercentage === null ? 'N/A' : `${overall.averagePercentage}%`}
          tone="amber"
        />
        <StatCard label="Overdue assignments" value={overall.overdueCount} tone="rose" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Upcoming deadlines">
          {data.upcomingDeadlines.length === 0 ? (
            <Empty text="No upcoming deadlines." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.upcomingDeadlines.map((a) => (
                <li key={a.id} className="py-2">
                  <p className="text-sm font-medium">{a.title}</p>
                  <p className="text-xs text-slate-500">
                    {a.courseTitle} · due {formatDateTime(a.dueDate)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent announcements">
          {data.recentAnnouncements.length === 0 ? (
            <Empty text="No announcements yet." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.recentAnnouncements.map((a) => (
                <li key={a.id} className="py-2">
                  <p className="text-sm font-medium">{a.title}</p>
                  <p className="text-xs text-slate-500">
                    {a.courseTitle} · {formatDate(a.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}

function InstructorDashboard({ data }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="My courses" value={data.totalCourses} />
        <StatCard label="Students" value={data.totalStudents} tone="emerald" />
        <StatCard label="Assignments" value={data.totalAssignments} tone="amber" />
        <StatCard label="Awaiting grading" value={data.awaitingGrading} tone="rose" />
      </div>

      <div className="mt-6">
        <Panel title="Submissions waiting for grading">
          {data.recentSubmissions.length === 0 ? (
            <Empty text="Nothing to grade right now." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.recentSubmissions.map((s) => (
                <li key={s.id} className="py-2">
                  <p className="text-sm font-medium">
                    {s.studentName} · {s.assignmentTitle}
                    {s.isLate && (
                      <span className="ml-2 rounded bg-rose-100 px-1.5 py-0.5 text-xs text-rose-700">
                        Late
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500">
                    {s.courseTitle} · submitted {formatDateTime(s.submittedAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}

function AdminDashboard({ data }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Total users" value={data.users.total} />
      <StatCard label="Students" value={data.users.students} tone="emerald" />
      <StatCard label="Instructors" value={data.users.instructors} tone="amber" />
      <StatCard label="Courses" value={data.totalCourses} />
      <StatCard label="Enrollments" value={data.totalEnrollments} tone="emerald" />
      <StatCard label="Assignments" value={data.totalAssignments} tone="amber" />
      <StatCard label="Submissions" value={data.totalSubmissions} tone="rose" />
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard')
      .then((res) => setData(res.dashboard))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold">Welcome, {user.name}</h1>
      <p className="mb-6 text-sm text-slate-500">Here is an overview of your activity.</p>

      {error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {!data && !error && <Spinner />}

      {data?.role === 'student' && <StudentDashboard data={data} />}
      {data?.role === 'instructor' && <InstructorDashboard data={data} />}
      {data?.role === 'admin' && <AdminDashboard data={data} />}
    </div>
  );
}
