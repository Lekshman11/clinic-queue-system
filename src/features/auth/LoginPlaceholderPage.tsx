import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { getSupabaseConfigStatus } from '../../lib/supabase';

export function LoginPlaceholderPage() {
  const { configured, missingVars } = getSupabaseConfigStatus();

  return (
    <div className="mx-auto max-w-md space-y-6">
      <Card className="space-y-5">
        <div className="space-y-2">
          <Badge tone="teal">Phase 1 Shell · /login</Badge>
          <h1 className="text-2xl font-semibold text-slate-900">
            Staff Sign-in
          </h1>
          <p className="text-sm text-slate-600">
            Pre-provisioned desk and doctor accounts will sign in here using
            Supabase Auth. Self-signup and role selection are disabled.
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          <p className="font-medium text-slate-900">Status</p>
          <p className="mt-1">
            Authentication flow and role-based database policies are scheduled
            for Phase 2.
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Supabase client configuration:{' '}
            {configured
              ? 'Environment variables detected.'
              : `Pending (${missingVars.join(', ')})`}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            Back to Home
          </Link>
          <Link
            to="/display"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            Public Display
          </Link>
        </div>
      </Card>
    </div>
  );
}

