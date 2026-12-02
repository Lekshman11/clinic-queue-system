import { AlertTriangle, Monitor, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../../components/brand/BrandLogo';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useAuth } from './AuthContext';

export function AuthLoadingView() {
  return (
    <div
      className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-12"
      role="status"
      aria-live="polite"
    >
      <Card className="w-full max-w-md space-y-4">
        <BrandLogo tone="light" size="sm" />
        <div className="h-6 w-48 animate-pulse rounded bg-[#EAE6DC]" />
        <div className="h-4 w-full animate-pulse rounded bg-[#F5F2EB]" />
        <span className="sr-only">Verifying staff session...</span>
      </Card>
    </div>
  );
}

export function AccessDeniedView() {
  const { signOut, user } = useAuth();

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <Card className="space-y-5">
        <div className="flex items-center justify-between">
          <Badge tone="amber">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            Access Denied
          </Badge>
          <BrandLogo tone="light" size="sm" />
        </div>

        <div className="space-y-2">
          <h1 className="font-heading text-2xl font-bold text-[#182320]">
            Staff profile not authorized
          </h1>
          <p className="text-sm leading-relaxed text-[#4F5D57]">
            Your account does not have an active MuraiCare staff profile or
            valid doctor assignment. Access is denied by default.
          </p>
          {user?.email ? (
            <p className="text-xs text-[#4F5D57]">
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
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#DCD8CE] bg-white px-4 py-2 text-sm font-medium text-[#182320] hover:bg-[#FAF8F4]"
          >
            <Monitor className="h-4 w-4 text-[#173D36]" aria-hidden="true" />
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
    <div className="mx-auto max-w-md px-4 py-12">
      <Card className="space-y-5">
        <div className="space-y-2" role="alert">
          <Badge tone="amber">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Verification Error
          </Badge>
          <h1 className="font-heading text-2xl font-bold text-[#182320]">
            Unable to verify staff access
          </h1>
          <p className="text-sm leading-relaxed text-[#4F5D57]">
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
