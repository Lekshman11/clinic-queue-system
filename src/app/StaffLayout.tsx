import { Link, Outlet } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { useAuth } from '../features/auth/AuthContext';

export function StaffLayout() {
  const { profile, doctor, user, signOut } = useAuth();

  const roleLabel =
    profile?.role === 'desk'
      ? 'Front Desk'
      : profile?.role === 'doctor'
        ? 'Doctor'
        : 'Staff';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to={profile?.role === 'doctor' ? '/doctor' : '/desk'}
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

            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="teal">{roleLabel}</Badge>
              {doctor ? (
                <Badge tone="emerald">{doctor.display_label}</Badge>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {user?.email ? (
              <span className="hidden text-xs text-slate-500 sm:inline">
                {user.email}
              </span>
            ) : null}
            <Link
              to="/display"
              className="inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              Public Display
            </Link>
            <Button
              variant="secondary"
              onClick={() => void signOut()}
              className="px-3.5"
            >
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>ClinicFlow Staff Workspace · Protected Session</span>
          <span>Synthetic test data only · Database RLS enforced</span>
        </div>
      </footer>
    </div>
  );
}

