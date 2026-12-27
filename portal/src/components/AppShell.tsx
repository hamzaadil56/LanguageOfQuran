import { NavLink, Outlet } from 'react-router-dom';
import { LogoMark } from './loq/LogoMark';

const navItems = [
  { to: '/', label: 'Screens', end: true },
  { to: '/flows', label: 'Flows', end: false },
  { to: '/requests', label: 'Requests', end: false },
];

export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f2efe8] text-on-canvas md:flex-row">
      <aside className="flex flex-col gap-6 bg-brand p-5 text-on-primary md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0">
        <div className="flex items-center gap-3">
          <LogoMark size={36} />
          <div className="flex flex-col">
            <span className="font-sans text-16 font-bold leading-body">LOQ</span>
            <span className="font-sans text-12 leading-body text-on-primary-muted">LOQ Design Portal</span>
          </div>
        </div>
        <nav aria-label="Portal sections">
          <ul className="flex gap-1 overflow-x-auto md:flex-col">
            {navItems.map(item => (
              <li key={item.to} className="shrink-0">
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    [
                      'flex min-h-11 items-center rounded-md px-3 py-2 font-sans text-14 font-semibold leading-body transition',
                      isActive
                        ? 'bg-on-primary-subtle text-on-primary'
                        : 'text-on-primary-muted hover:bg-on-primary-subtle hover:text-on-primary',
                    ].join(' ')
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 overflow-auto bg-[#f2efe8] p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
