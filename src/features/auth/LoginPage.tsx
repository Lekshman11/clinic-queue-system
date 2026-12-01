import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { useAuth } from './AuthContext';

export function LoginPage() {
  const { signIn, isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      const result = await signIn(email, password);
      if (!result.ok) {
        setFormError(result.error ?? 'Unable to sign in.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-5 py-2">
      <Card className="space-y-6 p-6 sm:p-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-teal-700 text-sm font-bold text-white"
              aria-hidden="true"
            >
              CF
            </span>
            <div>
              <p className="text-base font-semibold text-slate-900">
                ClinicFlow
              </p>
              <p className="text-xs text-slate-500">Staff Portal</p>
            </div>
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Staff Sign-in
            </h1>
            <p className="text-sm text-slate-600">
              Sign in with your pre-provisioned front-desk or doctor account.
              Your workspace is assigned automatically by your staff profile.
            </p>
          </div>
        </div>

        {!isConfigured ? (
          <div
            className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900"
            role="alert"
          >
            Supabase client environment variables are not configured.
          </div>
        ) : null}

        {formError ? (
          <div
            className="rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-800"
            role="alert"
          >
            {formError}
          </div>
        ) : null}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
          <Input
            id="staff-email"
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="staff@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={submitting}
            required
          />

          <div className="space-y-1.5">
            <label
              htmlFor="staff-password"
              className="text-sm font-medium text-slate-800"
            >
              Password
            </label>
            <div className="flex gap-2">
              <input
                id="staff-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                required
                className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-teal-600 focus:outline-none"
              />
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="shrink-0 px-3"
              >
                {showPassword ? 'Hide' : 'Show'}
              </Button>
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={submitting || !isConfigured}
            className="w-full"
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-sm">
          <Link
            to="/display"
            className="inline-flex min-h-[44px] items-center font-medium text-teal-700 hover:text-teal-800 hover:underline"
          >
            Open Public Waiting-Room Display &rarr;
          </Link>
        </div>
      </Card>

      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950">
        <div className="flex items-center gap-2">
          <Badge tone="amber">Synthetic Demo Only</Badge>
        </div>
        <p className="mt-1.5 leading-relaxed text-amber-900">
          Public sign-up and self-service role switching are disabled. Use only
          authorized synthetic test credentials.
        </p>
      </div>
    </div>
  );
}

