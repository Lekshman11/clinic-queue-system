import { Link, NavLink, Outlet } from 'react-router-dom';

function navLinkClass({ isActive }: { isActive: boolean }) {
  return `inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-teal-50 text-teal-800'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`;
}

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-slate-900"
          >
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-sm font-bold text-white"
              aria-hidden="true"
            >
              CF
            </span>
            <span>ClinicFlow</span>
          </Link>

          <nav aria-label="Primary navigation" className="flex items-center gap-1 sm:gap-2">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/display" className={navLinkClass}>
              Public Display
            </NavLink>
            <NavLink to="/login" className={navLinkClass}>
              Staff Sign-in
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>ClinicFlow · JJCET 48-Hour Build Challenge (Option A)</span>
          <span>Synthetic test data only · No clinical production claims</span>
        </div>
      </footer>
    </div>
  );
}

