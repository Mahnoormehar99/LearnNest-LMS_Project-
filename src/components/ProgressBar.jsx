export default function ProgressBar({ value }) {
  const percent = Math.min(100, Math.max(0, value || 0));
  return (
    <div className="h-2 w-full rounded-full bg-slate-200">
      <div className="h-2 rounded-full bg-indigo-600" style={{ width: `${percent}%` }} />
    </div>
  );
}
