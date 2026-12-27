'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import Spinner from '@/components/Spinner';
import Alert from '@/components/Alert';
import StudentSubmission from '@/components/assignment/StudentSubmission';
import InstructorSubmissions from '@/components/assignment/InstructorSubmissions';

export default function AssignmentPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [assignment, setAssignment] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/assignments/${id}`)
      .then((res) => setAssignment(res.assignment))
      .catch((err) => setError(err.message));
  }, [id]);

  if (!assignment && !error) return <Spinner />;

  if (!assignment) {
    return (
      <div>
        <Alert>{error}</Alert>
        <Link href="/courses" className="text-sm text-indigo-600 hover:underline">
          ← Back to courses
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href={`/courses/${assignment.courseId}`}
        className="text-sm text-indigo-600 hover:underline"
      >
        ← Back to course
      </Link>

      <div className="rounded-xl bg-white p-5 shadow-sm">
        <h1 className="text-2xl font-bold">{assignment.title}</h1>
        <p className="mt-1 text-sm text-slate-500">
          Due {formatDateTime(assignment.dueDate)} · {assignment.maxMarks} marks
        </p>
        {assignment.description && (
          <p className="mt-3 whitespace-pre-wrap text-sm">{assignment.description}</p>
        )}
      </div>

      {user.role === 'student' ? (
        <StudentSubmission assignment={assignment} />
      ) : (
        <InstructorSubmissions assignment={assignment} />
      )}
    </div>
  );
}
