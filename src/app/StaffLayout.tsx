import {
  ClipboardList,
  LogOut,
  Menu,
  Monitor,
  Stethoscope,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { BrandLogo } from '../components/brand/BrandLogo';
import { useAuth } from '../features/auth/AuthContext';

export function StaffLayout() {
  const { profile, doctor, user, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isDesk = profile?.role === 'desk';
  const isDoctor = profile?.role === 'doctor';
  const workspaceTitle = isDesk
    ? 'Front Desk'
    : isDoctor
      ? 'Doctor Consultation'
      : 'Staff Workspace';

  const homePath = isDoctor ? '/doctor' : '/desk';

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F2EB] text-[#182320] lg:flex-row">
      {/* Desktop Forest-Green Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between bg-[#173D36] p-5 text-[#F5F2EB] lg:flex">
        <div className="space-y-8">
          <Link to={homePath} aria-label="MuraiCare Workspace">
            <BrandLogo tone="dark" size="md" showTagline />
          </Link>

          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] font-semibold tracking-wider text-[#DCE7D7]/70 uppercase">
              Active Workspace
            </p>
            <p className="mt-1 font-heading text-sm font-semibold text-[#F5F2EB]">
              {workspaceTitle}
            </p>
            {doctor ? (
              <span className="mt-2 inline-block rounded bg-[#D0E787] px-2 py-0.5 text-xs font-semibold text-[#173D36]">
                {doctor.display_label}
              </span>
            ) : null}
          </div>

          <nav aria-label="Staff navigation" className="space-y-1.5">
            {isDesk ? (
              <NavLink
                to="/desk"
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#D0E787] text-[#173D36]'
                      : 'text-[#DCE7D7] hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
                Queue &amp; Check-in
              </NavLink>
            ) : null}

            {isDoctor ? (
              <NavLink
                to="/doctor"
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#D0E787] text-[#173D36]'
                      : 'text-[#DCE7D7] hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Stethoscope className="h-4 w-4" aria-hidden="true" />
                My Queue
              </NavLink>
            ) : null}

            <Link
              to="/display"
              className="flex min-h-[44px] items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#DCE7D7] transition-colors hover:bg-white/10 hover:text-white"
            >
              <Monitor className="h-4 w-4" aria-hidden="true" />
              Public Display
            </Link>
          </nav>
        </div>

        <div className="space-y-3 border-t border-white/10 pt-4">
          {user?.email ? (
            <p className="truncate text-xs text-[#DCE7D7]/80" title={user.email}>
              {user.email}
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/5 px-3.5 py-2 text-sm font-medium text-[#F5F2EB] transition-colors hover:bg-white/15"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile Compact Header + Accessible Drawer */}
      <header className="border-b border-[#112E29] bg-[#173D36] text-[#F5F2EB] lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <Link to={homePath} className="flex items-center gap-2.5">
            <BrandLogo tone="dark" size="sm" />
            {doctor ? (
              <span className="rounded bg-[#D0E787] px-2 py-0.5 text-[11px] font-semibold text-[#173D36]">
                {doctor.display_label}
              </span>
            ) : (
              <span className="rounded bg-white/10 px-2 py-0.5 text-[11px] font-medium text-[#DCE7D7]">
                {workspaceTitle}
              </span>
            )}
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-medium text-[#F5F2EB] hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign out
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle staff navigation"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-white/20 text-[#F5F2EB] hover:bg-white/10"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <nav
            aria-label="Mobile staff navigation"
            className="space-y-1 border-t border-white/10 px-4 py-3"
          >
            {isDesk ? (
              <Link
                to="/desk"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center gap-2.5 rounded-lg bg-white/10 px-3 text-sm font-medium text-white"
              >
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
                Queue &amp; Check-in
              </Link>
            ) : null}
            {isDoctor ? (
              <Link
                to="/doctor"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center gap-2.5 rounded-lg bg-white/10 px-3 text-sm font-medium text-white"
              >
                <Stethoscope className="h-4 w-4" aria-hidden="true" />
                My Queue
              </Link>
            ) : null}
            <Link
              to="/display"
              onClick={() => setMobileMenuOpen(false)}
              className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-[#DCE7D7] hover:bg-white/10"
            >
              <Monitor className="h-4 w-4" aria-hidden="true" />
              Public Display
            </Link>
            {user?.email ? (
              <p className="px-3 pt-1 text-xs text-[#DCE7D7]/70">
                {user.email}
              </p>
            ) : null}
          </nav>
        ) : null}
      </header>

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <Outlet />
        </main>
        <footer className="border-t border-[#DCD8CE] bg-[#FAF8F4] px-4 py-3 text-xs text-[#4F5D57] sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-6xl flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <span>MuraiCare Staff Workspace · Database RLS Enforced</span>
            <span>Synthetic demonstration data only</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
