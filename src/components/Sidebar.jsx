'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

const NAV_ITEMS = {
  student: [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/courses', label: 'Courses' },
    { href: '/progress', label: 'My Progress' },
  ],
  instructor: [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/courses', label: 'Courses' },
  ],
  admin: [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/courses', label: 'All Courses' },
  ],
};

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const items = NAV_ITEMS[user.role] || [];

  return (
    <>
      {/* Dark overlay behind the sidebar on phones */}
      {open && <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={onClose} />}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-slate-900 text-slate-100 transition-transform md:static md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-6 py-5 text-xl font-bold tracking-tight">
          Learn <span className="text-indigo-400">Nest</span>
        </div>

        <nav className="space-y-1 px-3">
          {items.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`block rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
