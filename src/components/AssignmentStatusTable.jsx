import Link from 'next/link';
import { formatDate } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';

export default function AssignmentStatusTable({ items }) {
  if (items.length === 0) {
    return <p className="text-sm text-slate-400">No assignments in this course yet.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 text-slate-500">
          <tr>
            <th className="py-2 pr-4 font-medium">Assignment</th>
            <th className="py-2 pr-4 font-medium">Due</th>
            <th className="py-2 pr-4 font-medium">Status</th>
            <th className="py-2 font-medium">Grade</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((a) => (
            <tr key={a.assignmentId}>
              <td className="py-2 pr-4">
                <Link
                  href={`/assignments/${a.assignmentId}`}
                  className="font-medium text-indigo-600 hover:underline"
                >
                  {a.title}
                </Link>
                {a.feedback && <p className="text-xs text-slate-500">Feedback: {a.feedback}</p>}
              </td>
              <td className="py-2 pr-4 text-slate-600">{formatDate(a.dueDate)}</td>
              <td className="py-2 pr-4">
                <StatusBadge status={a.status} />
                {a.isLate && <span className="ml-2 text-xs text-rose-600">Late</span>}
              </td>
              <td className="py-2 font-medium">
                {a.status === 'graded' ? `${a.grade}/${a.maxMarks}` : '-'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
