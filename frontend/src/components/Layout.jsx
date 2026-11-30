import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { BarChart3, FileText, History, LayoutDashboard, Menu, Moon, PlusCircle, Settings, Sun, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/setup', label: 'New interview', icon: PlusCircle },
  { to: '/resume', label: 'Resume interview', icon: FileText },
  { to: '/history', label: 'History', icon: History },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5 px-2" aria-label="MockMate AI home">
      <span className="brand-mark flex h-9 w-9 items-center justify-center rounded-xl text-white">
        <svg viewBox="0 0 64 64" className="h-6 w-6" aria-hidden="true">
          <path d="M16 42V24l16 12 16-12v18" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="50" cy="15" r="5" fill="#fbbf24" />
        </svg>
      </span>
      <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">MockMate AI</span>
    </Link>
  );
}

function NavList({ onNavigate }) {
  return (
    <nav className="mt-8 flex flex-col gap-1" aria-label="Main">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
              isActive
                ? 'bg-gradient-to-r from-violet-700 via-violet-600 to-fuchsia-600 text-white shadow-md shadow-violet-950/20 dark:from-violet-600 dark:via-violet-600 dark:to-fuchsia-600'
                : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-ink-800'
            }`
          }
        >
          <Icon className="h-[18px] w-[18px]" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { theme, toggleTheme } = useApp();
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="sidebar-shell fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white px-4 py-6 dark:border-ink-700 dark:bg-ink-850 lg:flex">
        <Brand />
        <NavList />
        <div className="mt-auto rounded-xl bg-brand-50 p-4 text-xs text-brand-900 dark:bg-brand-500/10 dark:text-brand-100">
          <p className="font-semibold">Tip</p>
          <p className="mt-1 leading-relaxed">Answer out loud first, then type or dictate it. Interviewers care about how clearly you explain.</p>
        </div>
      </aside>

      {/* Mobile drawer */}
      <div className={`fixed inset-0 z-40 lg:hidden ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
        <div className={`absolute inset-0 bg-slate-900/50 transition-opacity ${open ? 'opacity-100' : 'opacity-0'}`} onClick={() => setOpen(false)} />
        <aside
          className={`sidebar-shell absolute inset-y-0 left-0 w-72 bg-white px-4 py-6 shadow-xl transition-transform duration-200 dark:bg-ink-850 ${
            open ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between">
            <Brand />
            <button type="button" className="btn-ghost !p-2" onClick={() => setOpen(false)} aria-label="Close menu">
              <X className="h-5 w-5" />
            </button>
          </div>
          <NavList onNavigate={() => setOpen(false)} />
        </aside>
      </div>

      <div className="lg:pl-64">
        <header className="app-header sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/75 px-4 backdrop-blur-xl dark:border-ink-700/80 dark:bg-ink-900/75 sm:px-8">
          <button type="button" className="btn-ghost !p-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn-ghost !p-2"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <Link to="/setup" className="btn-primary !py-2">
              <PlusCircle className="h-4 w-4" />
              <span className="hidden sm:inline">New interview</span>
              <span className="sm:hidden">New</span>
            </Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
          <div key={location.pathname} className="animate-fade-up">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
