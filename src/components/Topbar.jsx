'use client';

import { useAuth } from '@/context/AuthContext';

const ROLE_STYLES = {
  admin: 'bg-rose-100 text-rose-700',
  instructor: 'bg-amber-100 text-amber-700',
  student: 'bg-emerald-100 text-emerald-700',
};

export default function Topbar({ onMenuClick }) {
  const { user, logout } = useAuth();

  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:px-6">
      <button
        onClick={onMenuClick}
        className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
        aria-label="Open menu"
      >
        <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <div className="hidden md:block" />

      <div className="flex items-center gap-3">
        <div className="text-right">
          <p className="text-sm font-semibold leading-tight">{user.name}</p>
          <span
            className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
              ROLE_STYLES[user.role]
            }`}
          >
            {user.role}
          </span>
        </div>
        <button
          onClick={logout}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Logout
        </button>
      </div>
    </header>
  );
}
