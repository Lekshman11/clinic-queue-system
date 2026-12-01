import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useAuth } from './AuthContext';

export function AuthLoadingView() {
  return (
    <div
      className="mx-auto flex max-w-md flex-col items-center justify-center py-12"
      role="status"
      aria-live="polite"
    >
      <Card className="w-full space-y-4">
        <div className="h-5 w-32 animate-pulse rounded bg-slate-200" />
        <div className="h-7 w-48 animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
        <span className="sr-only">Verifying staff session...</span>
      </Card>
    </div>
  );
}

export function AccessDeniedView() {
  const { signOut, user } = useAuth();

  return (
    <div className="mx-auto max-w-md py-6">
      <Card className="space-y-5">
        <div className="space-y-2">
          <Badge tone="amber">Access Denied</Badge>
          <h1 className="text-2xl font-semibold text-slate-900">
            Staff profile not authorized
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            Your account does not have an active ClinicFlow staff profile or
            valid doctor assignment. Access is denied by default.
          </p>
          {user?.email ? (
            <p className="text-xs text-slate-500">
              Signed in as <span className="font-medium">{user.email}</span>
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-3">
          <Button variant="primary" onClick={() => void signOut()}>
            Sign out
          </Button>
          <Link
            to="/display"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            Public Display
          </Link>
        </div>
      </Card>
    </div>
  );
}

export function AuthErrorView() {
  const { errorMessage, retryProfile, signOut } = useAuth();

  return (
    <div className="mx-auto max-w-md py-6">
      <Card className="space-y-5" >
        <div className="space-y-2" role="alert">
          <Badge tone="amber">Verification Error</Badge>
          <h1 className="text-2xl font-semibold text-slate-900">
            Unable to verify staff access
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            {errorMessage ??
              'A temporary error occurred while verifying your staff profile.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button variant="primary" onClick={retryProfile}>
            Retry verification
          </Button>
          <Button variant="secondary" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>
      </Card>
    </div>
  );
}

