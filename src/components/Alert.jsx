export default function Alert({ type = 'error', children }) {
  if (!children) return null;
  const styles =
    type === 'error' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700';
  return <div className={`mb-4 rounded-lg px-4 py-3 text-sm ${styles}`}>{children}</div>;
}
