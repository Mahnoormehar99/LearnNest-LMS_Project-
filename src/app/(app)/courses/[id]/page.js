'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import Spinner from '@/components/Spinner';
import Alert from '@/components/Alert';
import Modal from '@/components/Modal';
import CourseForm from '@/components/CourseForm';
import AssignmentsTab from '@/components/course-tabs/AssignmentsTab';
import AnnouncementsTab from '@/components/course-tabs/AnnouncementsTab';
import ResourcesTab from '@/components/course-tabs/ResourcesTab';
import ProgressTab from '@/components/course-tabs/ProgressTab';
import StudentsTab from '@/components/course-tabs/StudentsTab';

export default function CourseDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [course, setCourse] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('assignments');
  const [showEdit, setShowEdit] = useState(false);

  const loadCourse = useCallback(async () => {
    try {
      const data = await api.get(`/courses/${id}`);
      setCourse(data.course);
    } catch (err) {
      setError(err.message);
    }
  }, [id]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const canManage =
    course && (user.role === 'admin' || course.instructorId === user.id);
  const isStudent = user.role === 'student';

  // A student who is not enrolled cannot see the course content
  const blockedStudent = course && isStudent && !course.isEnrolled;

  const handleDelete = async () => {
    if (!confirm('Delete this course with all its assignments, submissions and files?')) return;
    try {
      await api.delete(`/courses/${course.id}`);
      router.replace('/courses');
    } catch (err) {
      setError(err.message);
    }
  };

  if (!course && !error) return <Spinner />;
  if (!course) {
    return (
      <div>
        <Alert>{error}</Alert>
        <Link href="/courses" className="text-sm text-indigo-600 hover:underline">
          ← Back to courses
        </Link>
      </div>
    );
  }

  const tabs = [
    { key: 'assignments', label: 'Assignments' },
    { key: 'announcements', label: 'Announcements' },
    { key: 'resources', label: 'Resources' },
    { key: 'progress', label: isStudent ? 'My Progress' : 'Progress' },
    ...(canManage ? [{ key: 'students', label: 'Students' }] : []),
  ];

  return (
    <div>
      <Link href="/courses" className="text-sm text-indigo-600 hover:underline">
        ← Back to courses
      </Link>

      <div className="mb-6 mt-3 rounded-xl bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="rounded bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
              {course.code}
            </span>
            <h1 className="mt-2 text-2xl font-bold">{course.title}</h1>
            <p className="mt-1 text-sm text-slate-500">
              {course.instructorName} · {course.enrolledCount} student
              {course.enrolledCount === 1 ? '' : 's'}
            </p>
            {course.description && <p className="mt-3 text-sm">{course.description}</p>}
          </div>

          {canManage && (
            <div className="flex gap-2">
              <button
                onClick={() => setShowEdit(true)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-100"
              >
                Edit
              </button>
              <button
                onClick={handleDelete}
                className="rounded-lg border border-rose-300 px-3 py-1.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      <Alert>{error}</Alert>

      {blockedStudent ? (
        <div className="rounded-xl bg-white p-10 text-center text-slate-500 shadow-sm">
          Enroll in this course from the Courses page to see its content.
        </div>
      ) : (
        <>
          <div className="mb-5 flex gap-1 overflow-x-auto border-b border-slate-200">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium ${
                  tab === t.key
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'assignments' && <AssignmentsTab course={course} canManage={canManage} />}
          {tab === 'announcements' && <AnnouncementsTab course={course} canManage={canManage} />}
          {tab === 'resources' && <ResourcesTab course={course} canManage={canManage} />}
          {tab === 'progress' && <ProgressTab course={course} canManage={canManage} />}
          {tab === 'students' && canManage && <StudentsTab course={course} />}
        </>
      )}

      {showEdit && (
        <Modal title="Edit course" onClose={() => setShowEdit(false)}>
          <CourseForm
            course={course}
            onSaved={() => {
              setShowEdit(false);
              loadCourse();
            }}
            onCancel={() => setShowEdit(false)}
          />
        </Modal>
      )}
    </div>
  );
}
