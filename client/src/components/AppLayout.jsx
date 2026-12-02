import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';
import Logo from './Logo';

const SIDEBAR_KEY = 'accessflow_sidebar_collapsed';

const NAV = {
  USER: [
    {
      section: 'Navigation',
      items: [
        { to: '/dashboard', also: '/projects', label: 'My Projects', icon: 'folder' },
        { to: '/analytics', label: 'Analytics', icon: 'check' },
        { to: '/issues', label: 'Issue Explorer', icon: 'globe' },
        { to: '/qa', label: 'QA Defect Hub', icon: 'menu' },
        { to: '/trust', label: 'Trust & Privacy', icon: 'eye' },
      ],
    },
  ],
  SQA_ENGINEER: [
    {
      section: 'QA Workspace',
      items: [
        { to: '/dashboard', also: '/projects', label: 'QA Projects', icon: 'folder' },
        { to: '/analytics', label: 'Analytics', icon: 'check' },
        { to: '/issues', label: 'Issue Explorer', icon: 'globe' },
        { to: '/qa', label: 'Defect & Retest Hub', icon: 'menu' },
        { to: '/trust', label: 'Trust & Privacy', icon: 'eye' },
      ],
    },
  ],
  ADMIN: [
    {
      section: 'Platform',
      items: [
        { to: '/admin/scans', label: 'All Scans', icon: 'globe' },
        { to: '/admin/analytics', label: 'Platform Analytics', icon: 'check' },
        { to: '/issues', label: 'Platform Issues', icon: 'folder' },
        { to: '/admin/ml', label: 'ML Evaluation', icon: 'menu' },
        { to: '/admin/ai-quality', label: 'AI Quality', icon: 'eye' },
        { to: '/qa', label: 'QA Defect Hub', icon: 'check' },
        { to: '/trust', label: 'Trust & Privacy', icon: 'folder' },
      ],
    },
  ],
};

function SidebarContent({ collapsed = false, onToggleCollapse = null }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex h-full flex-col p-3.5 text-[var(--color-sidebar-fg)]">
      <div className={`flex items-center pb-4 ${collapsed ? 'flex-col gap-3' : 'justify-between px-1.5'}`}>
        <Link
          to="/"
          aria-label="AccessFlow home"
          title="AccessFlow home"
          className="inline-block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Logo light collapsed={collapsed} />
        </Link>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/8 text-[var(--color-sidebar-fg)] transition-colors hover:bg-white/15"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className={`h-4 w-4 stroke-current transition-transform ${collapsed ? 'rotate-180' : ''}`}
              fill="none"
              strokeWidth="2"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
            </svg>
          </button>
        )}
      </div>

      <nav aria-label="Main" className="flex-1 space-y-2">
        {(NAV[user.role] || NAV.USER).map((group) => (
          <div key={group.section}>
            {!collapsed && (
              <p className="mx-2 mb-2 mt-3 text-[11px] font-medium uppercase tracking-widest text-[var(--color-sidebar-muted)]">
                {group.section}
              </p>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const active = pathname === item.to || (item.also && pathname.startsWith(item.also));
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    aria-label={collapsed ? item.label : undefined}
                    title={collapsed ? item.label : undefined}
                    className={`flex min-h-11 items-center rounded-xl transition-colors ${
                      collapsed ? 'justify-center px-0' : 'gap-3 px-3'
                    } ${
                      active
                        ? 'bg-white/14 text-[var(--color-sidebar-fg)] shadow-[inset_3px_0_0_var(--color-sidebar-accent)]'
                        : 'hover:bg-white/8'
                    }`}
                  >
                    <Icon name={item.icon} />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className={`border-t border-white/12 pt-4 text-[13px] ${collapsed ? 'flex flex-col items-center' : ''}`}>
        {!collapsed ? (
          <>
            <p className="break-all font-semibold text-[var(--color-sidebar-fg)]">{user.email}</p>
            <p className="mt-1 text-[var(--color-sidebar-muted)]">
              {user.role === 'ADMIN' ? 'Admin account' : 'User account'}
            </p>
          </>
        ) : (
          <div
            title={user.email}
            className="mb-2 grid h-9 w-9 place-items-center rounded-full bg-white/12 text-xs font-bold text-[var(--color-sidebar-fg)]"
            aria-hidden="true"
          >
            {user.email[0].toUpperCase()}
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          aria-label={collapsed ? 'Log out' : undefined}
          title={collapsed ? 'Log out' : undefined}
          className={`mt-2 flex min-h-11 items-center rounded-xl hover:bg-white/8 hover:text-white ${
            collapsed ? 'w-11 justify-center' : 'w-full gap-3 px-2'
          }`}
        >
          <Icon name="out" />
          {!collapsed && <span>Log out</span>}
        </button>
      </div>
    </div>
  );
}

export default function AppLayout({ title, children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  return (
    <div className="flex min-h-screen bg-page text-ink">
      <aside
        className={`hidden shrink-0 bg-[var(--color-sidebar)] transition-[width] duration-200 md:block ${
          collapsed ? 'w-[78px]' : 'w-64'
        }`}
      >
        <SidebarContent collapsed={collapsed} onToggleCollapse={toggleCollapse} />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <aside className="w-64 bg-[var(--color-sidebar)]">
            <SidebarContent collapsed={false} />
          </aside>
          <button aria-label="Close menu" onClick={() => setOpen(false)} className="flex-1 bg-black/50" />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center gap-3 border-b border-line bg-ivory px-4 md:px-6">
          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={open}
            onClick={() => setOpen(true)}
            className="grid h-11 w-11 place-items-center rounded-xl border border-line md:hidden"
          >
            <Icon name="menu" />
          </button>

          <p className="text-base font-bold text-forest">{title}</p>

          <div
            className="ml-auto grid h-10 w-10 place-items-center rounded-full bg-forest font-bold text-[var(--color-btn-fg)] ring-2 ring-pink/40"
            aria-hidden="true"
          >
            {user.email[0].toUpperCase()}
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6">{children}</main>
        <footer className="px-6 pb-6 text-[13px] text-muted">© 2026 AccessFlow</footer>
      </div>
    </div>
  );
}
