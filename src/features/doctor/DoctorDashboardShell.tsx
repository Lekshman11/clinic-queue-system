import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../auth/AuthContext';

export function DoctorDashboardShell() {
  const { user, profile, doctor } = useAuth();

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="teal">Authenticated · Doctor</Badge>
          {doctor ? (
            <Badge tone="emerald">{doctor.display_label}</Badge>
          ) : null}
          <Badge tone="slate">Phase 3 Protected Shell</Badge>
        </div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Doctor Queue Workspace
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
          Your session is verified against your trusted{' '}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
            doctor
          </code>{' '}
          profile and active doctor assignment. Queue call-next and completion
          controls will be implemented in Phase 5.
        </p>
        <dl className="grid gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs font-medium text-slate-500 uppercase">
              Signed-in Account
            </dt>
            <dd className="mt-1 font-medium text-slate-900">
              {user?.email ?? 'Authenticated doctor'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 uppercase">
              Trusted Role
            </dt>
            <dd className="mt-1 font-medium text-slate-900">
              {profile?.role ?? 'doctor'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 uppercase">
              Assigned Doctor
            </dt>
            <dd className="mt-1 font-medium text-slate-900">
              {doctor?.display_label ?? 'Unassigned'}
            </dd>
          </div>
        </dl>
      </Card>
    </div>
  );
}

