'use client';

import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { Loading } from '@/components/ui';

const NAV = [
  { group: 'Studio', items: [{ href: '/overview', label: 'Overview', icon: '◈' }] },
  {
    group: 'Content',
    items: [
      { href: '/courses', label: 'Courses', icon: '▤' },
      { href: '/library', label: 'Content Library', icon: '▦' },
    ],
  },
  {
    group: 'Insights',
    items: [
      { href: '/analytics', label: 'Analytics', icon: '◔' },
      { href: '/audit', label: 'Audit Log', icon: '≡' },
    ],
  },
];

export default function PortalLayout({ children }: { children: ReactNode }) {
  const { user, loading, logout, canAdmin } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return <Loading label="Checking your session…" />;
  }

  const initials = user.displayName
    .split(/\s+/)
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">ق</div>
          <div>
            <div className="brand-name">LOQ Studio</div>
            <div className="brand-sub">Content Engine</div>
          </div>
        </div>
        {NAV.map(section => (
          <div key={section.group}>
            <div className="nav-group-label">{section.group}</div>
            {section.items.map(item => (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link ${pathname === item.href || pathname.startsWith(`${item.href}/`) ? 'active' : ''}`}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </div>
        ))}
        <div className="sidebar-footer">
          {canAdmin && (
            <div className="small" style={{ color: '#8fae9f', padding: '0 6px 8px' }}>
              Admin role · full governance access
            </div>
          )}
          <div className="who">
            <div className="avatar">{initials || '?'}</div>
            <div style={{ minWidth: 0 }}>
              <div className="who-name truncate">{user.displayName}</div>
              <div className="who-role">{user.role}</div>
            </div>
          </div>
          <button
            className="btn btn-sm"
            style={{ width: '100%', background: 'transparent', color: '#cfe2da', borderColor: 'rgba(255,255,255,0.18)' }}
            onClick={() => {
              logout();
              router.replace('/login');
            }}
          >
            Sign out
          </button>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <div className="topbar-title">
            Language of Quran · Adaptive Learning Content Engine
          </div>
          <div className="row">
            <span className={`badge tone-emerald`}>{user.role}</span>
            <a className="small" href="http://localhost:4000/api/docs" target="_blank" rel="noreferrer">
              API docs ↗
            </a>
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
