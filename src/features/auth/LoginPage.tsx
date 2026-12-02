import { ArrowLeft, Eye, EyeOff, Monitor } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../../components/brand/BrandLogo';
import { Button } from '../../components/ui/Button';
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
    <div className="grid min-h-screen bg-[#F5F2EB] lg:grid-cols-12">
      {/* Desktop Forest-Green Brand Panel */}
      <aside className="hidden flex-col justify-between bg-[#173D36] p-10 text-[#F5F2EB] lg:col-span-5 lg:flex xl:p-14">
        <div className="space-y-8">
          <Link to="/" aria-label="MuraiCare Home">
            <BrandLogo tone="dark" size="lg" showTagline />
          </Link>

          <div className="space-y-4 pt-6">
            <h2 className="font-heading text-3xl font-bold tracking-tight text-[#F5F2EB]">
              Orderly turns for calm clinical mornings.
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-[#DCE7D7]/90">
              Front-desk check-in and isolated doctor consultation queues—all
              verified against your trusted clinic profile.
            </p>
          </div>
        </div>

        {/* Restrained original queue-progression illustration */}
        <div className="space-y-4">
          <div className="space-y-4 rounded-2xl border border-white/15 bg-white/5 p-6">
            <p className="text-[11px] font-semibold tracking-widest text-[#DCE7D7]/70 uppercase">
              Queue Flow
            </p>
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs">
                <span className="font-medium text-[#DCE7D7]">01 · Desk Check-in</span>
                <span className="font-token rounded bg-white/10 px-2 py-0.5 text-[#F5F2EB]">
                  Token Issued
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-[#D0E787]/40 bg-[#0F2A25] px-3.5 py-2.5 text-xs">
                <span className="font-medium text-[#F5F2EB]">02 · Waiting Room</span>
                <span className="font-token font-bold text-[#D0E787]">
                  014 · Next
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs">
                <span className="font-medium text-[#DCE7D7]">03 · Consultation</span>
                <span className="font-semibold text-[#D0E787]">Verified</span>
              </div>
            </div>
            <p className="border-t border-white/10 pt-3 text-xs text-[#DCE7D7]/75">
              Every turn matters · Role-verified clinic access
            </p>
          </div>
        </div>
      </aside>

      {/* Warm Ivory Login Panel */}
      <main className="flex flex-col justify-between px-4 py-6 sm:px-8 lg:col-span-7 lg:px-14 lg:py-10">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#4F5D57] hover:text-[#182320]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Home
          </Link>
          <div className="lg:hidden">
            <BrandLogo tone="light" size="sm" />
          </div>
        </div>

        <div className="mx-auto my-8 w-full max-w-md space-y-6">
          <div className="space-y-2">
            <h1 className="font-heading text-3xl font-bold tracking-tight text-[#182320]">
              Staff Sign-in
            </h1>
            <p className="text-sm leading-relaxed text-[#4F5D57]">
              Sign in with your clinic staff account. We&apos;ll take you to
              your assigned workspace.
            </p>
          </div>

          <div className="rounded-xl border border-[#DCD8CE] bg-white p-6 sm:p-8">
            {!isConfigured ? (
              <div
                className="mb-4 rounded-lg border border-[#E7C6B3] bg-[#FBF2EC] p-3.5 text-sm text-[#8F4A2B]"
                role="alert"
              >
                Supabase client environment variables are not configured.
              </div>
            ) : null}

            {formError ? (
              <div
                className="mb-4 rounded-lg border border-[#E7C6B3] bg-[#FBF2EC] p-3.5 text-sm font-medium text-[#8F4A2B]"
                role="alert"
              >
                {formError}
              </div>
            ) : null}

            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="space-y-4"
              noValidate
            >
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
                  className="text-sm font-medium text-[#182320]"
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
                    className="min-h-[44px] w-full rounded-lg border border-[#DCD8CE] bg-white px-3.5 py-2 text-sm text-[#182320] placeholder:text-[#7A8681] transition-colors focus:border-[#173D36] focus:outline-none"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="shrink-0 px-3"
                  >
                    {showPassword ? (
                      <>
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                        <span className="sr-only sm:not-sr-only">Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-4 w-4" aria-hidden="true" />
                        <span className="sr-only sm:not-sr-only">Show</span>
                      </>
                    )}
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

            <div className="mt-5 border-t border-[#ECE9E1] pt-4">
              <Link
                to="/display"
                className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#173D36] hover:underline"
              >
                <Monitor className="h-4 w-4" aria-hidden="true" />
                Open Public Waiting-Room Display
              </Link>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[#4F5D57]">
            Synthetic demonstration accounts only. Public sign-up and
            self-service role switching are disabled.
          </p>
        </div>

        <p className="text-xs text-[#4F5D57]">
          MuraiCare · Every turn matters.
        </p>
      </main>
    </div>
  );
}
