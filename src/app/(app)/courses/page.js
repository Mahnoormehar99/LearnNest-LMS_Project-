'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import Spinner from '@/components/Spinner';
import Alert from '@/components/Alert';
import Modal from '@/components/Modal';
import CourseForm from '@/components/CourseForm';

export default function CoursesPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState(null);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [view, setView] = useState('mine'); // 'mine' or 'all'
  const [busyId, setBusyId] = useState(null);

  const isStudent = user.role === 'student';
  const canCreate = user.role === 'instructor' || user.role === 'admin';

  const loadCourses = useCallback(async () => {
    setError('');
    try {
      // Admin always sees everything; others can switch between "mine" and "all"
      const query = view === 'mine' && user.role !== 'admin' ? '?mine=true' : '';
      const data = await api.get(`/courses${query}`);
      setCourses(data.courses);
    } catch (err) {
      setError(err.message);
    }
  }, [view, user.role]);

  useEffect(() => {
    setCourses(null);
    loadCourses();
  }, [loadCourses]);

  const toggleEnroll = async (course) => {
    setBusyId(course.id);
    setError('');
    try {
      if (course.isEnrolled) await api.delete(`/courses/${course.id}/enroll`);
      else await api.post(`/courses/${course.id}/enroll`);
      await loadCourses();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaved = () => {
    setShowForm(false);
    loadCourses();
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">
            {user.role === 'admin' ? 'All courses' : 'Courses'}
          </h1>
          <p className="text-sm text-slate-500">
            {isStudent
              ? 'Browse the catalog and enroll in courses.'
              : 'Manage your courses and students.'}
          </p>
        </div>
        {canCreate && (
          <button
            onClick={() => setShowForm(true)}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            + New course
          </button>
        )}
      </div>

      {user.role !== 'admin' && (
        <div className="mb-5 inline-flex rounded-lg bg-white p-1 shadow-sm">
          {[
            { key: 'mine', label: 'My courses' },
            { key: 'all', label: 'All courses' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setView(tab.key)}
              className={`rounded-md px-4 py-1.5 text-sm font-medium ${
                view === tab.key ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      <Alert>{error}</Alert>
      {!courses && !error && <Spinner />}

      {courses && courses.length === 0 && (
        <div className="rounded-xl bg-white p-10 text-center text-slate-500 shadow-sm">
          {view === 'mine' && user.role !== 'admin'
            ? isStudent
              ? 'You are not enrolled in any course yet. Open the "All courses" tab to enroll.'
              : 'You have not created any course yet.'
            : 'No courses available yet.'}
        </div>
      )}

      {courses && courses.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <div key={course.id} className="flex flex-col rounded-xl bg-white p-5 shadow-sm">
              <span className="w-fit rounded bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                {course.code}
              </span>
              <h2 className="mt-2 text-lg font-semibold">{course.title}</h2>
              <p className="mt-1 line-clamp-2 flex-1 text-sm text-slate-500">
                {course.description || 'No description.'}
              </p>
              <p className="mt-3 text-xs text-slate-500">
                {course.instructorName} · {course.enrolledCount} student
                {course.enrolledCount === 1 ? '' : 's'}
              </p>

              <div className="mt-4 flex gap-2">
                {/* Instructors and admins can open any course they manage;
                    students can open only courses they are enrolled in */}
                {(!isStudent || course.isEnrolled) && (
                  <Link
                    href={`/courses/${course.id}`}
                    className="flex-1 rounded-lg bg-slate-900 px-3 py-2 text-center text-sm font-medium text-white hover:bg-slate-700"
                  >
                    Open
                  </Link>
                )}
                {isStudent && (
                  <button
                    onClick={() => toggleEnroll(course)}
                    disabled={busyId === course.id}
                    className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-60 ${
                      course.isEnrolled
                        ? 'border border-rose-300 text-rose-600 hover:bg-rose-50'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700'
                    }`}
                  >
                    {course.isEnrolled ? 'Unenroll' : 'Enroll'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <Modal title="New course" onClose={() => setShowForm(false)}>
          <CourseForm onSaved={handleSaved} onCancel={() => setShowForm(false)} />
        </Modal>
      )}
    </div>
  );
}
