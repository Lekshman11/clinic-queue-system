import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';

export function DeskPlaceholderPage() {
  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="teal">Phase 1 Shell · /desk</Badge>
          <Badge tone="slate">Front Desk Route</Badge>
        </div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Front Desk Workspace
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
          In later phases, authenticated front-desk staff will register walk-in
          patients, issue atomic clinic-wide daily tokens, and view today’s
          visit timeline in Asia/Kolkata (IST). Access will be enforced by
          Supabase Auth and PostgreSQL RLS.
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

