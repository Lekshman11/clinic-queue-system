import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';

export function DoctorPlaceholderPage() {
  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="teal">Phase 1 Shell · /doctor</Badge>
          <Badge tone="slate">Doctor Route</Badge>
        </div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Doctor Queue Workspace
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
          In later phases, each authenticated doctor will view only their own
          assigned queue for today, call the oldest waiting token, and mark the
          active visit complete. Cross-doctor access will be denied at the
          PostgreSQL boundary.
        </p>
        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            Back to Home
          </Link>
        </div>
      </Card>
    </div>
  );
}

