const STYLES = {
  pending: 'bg-slate-100 text-slate-600',
  overdue: 'bg-rose-100 text-rose-700',
  submitted: 'bg-blue-100 text-blue-700',
  graded: 'bg-emerald-100 text-emerald-700',
};

const LABELS = {
  pending: 'Pending',
  overdue: 'Overdue',
  submitted: 'Submitted',
  graded: 'Graded',
};

export default function StatusBadge({ status }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STYLES[status]}`}>
      {LABELS[status] || status}
    </span>
  );
}
