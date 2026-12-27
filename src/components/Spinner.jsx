export default function Spinner({ fullPage = false }) {
  const circle = (
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
  );

  if (fullPage) {
    return <div className="flex min-h-screen items-center justify-center">{circle}</div>;
  }
  return <div className="flex justify-center py-10">{circle}</div>;
}
