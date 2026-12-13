import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-6xl" aria-hidden="true">
        🎭
      </p>
      <h1 className="text-2xl font-extrabold text-slate-900">This page left the stage</h1>
      <p className="text-sm text-slate-500">The page you're looking for doesn't exist.</p>
      <Link to="/" className="mt-2 font-semibold text-indigo-600 hover:text-indigo-500">
        Back to events →
      </Link>
    </div>
  );
}
