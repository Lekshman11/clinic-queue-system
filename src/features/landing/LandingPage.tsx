import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';

const workflows = [
  {
    title: 'Front Desk',
    badge: 'Authenticated · /desk',
    tone: 'teal' as const,
    description:
      'Register walk-in patients, issue atomic clinic-wide daily queue numbers, and monitor today’s visit timeline in IST.',
    route: '/desk',
    actionLabel: 'Preview Desk Route',
  },
  {
    title: 'Doctor Queue',
    badge: 'Authenticated · /doctor',
    tone: 'slate' as const,
    description:
      'View only your assigned today queue in strict FIFO order, call the next waiting token, and complete the active visit.',
    route: '/doctor',
    actionLabel: 'Preview Doctor Route',
  },
  {
    title: 'Waiting-Room Display',
    badge: 'Public · /display',
    tone: 'emerald' as const,
    description:
      'Number-only live display for Doctor 1 and Doctor 2 showing the current token and up to three waiting numbers—no patient PII.',
    route: '/display',
    actionLabel: 'Open Public Display',
  },
];

export function LandingPage() {
  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        <div className="max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="teal">Phase 1 · Project Foundation</Badge>
            <Badge tone="amber">Synthetic Demo Environment Only</Badge>
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Calm, predictable clinic queue management for two doctors.
          </h1>

          <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
            ClinicFlow coordinates walk-in patient registration at the front
            desk, isolated per-doctor consultation queues, and a number-only
            waiting-room display—enforced at the PostgreSQL boundary.
          </p>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
            <Link
              to="/login"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-teal-800"
            >
              Staff Sign-in
            </Link>
            <Link
              to="/display"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 shadow-xs transition-colors hover:bg-slate-50"
            >
              Public Waiting-Room Display
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="workflows-heading" className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2
            id="workflows-heading"
            className="text-lg font-semibold text-slate-900"
          >
            System Surfaces (Option A)
          </h2>
          <p className="text-sm text-slate-500">
            Authentication, database schema, and queue RPCs will be added in
            subsequent phases.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {workflows.map((item) => (
            <Card key={item.title} className="flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <Badge tone={item.tone}>{item.badge}</Badge>
                <h3 className="text-base font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
              <div>
                <Link
                  to={item.route}
                  className="inline-flex min-h-[44px] items-center text-sm font-medium text-teal-700 hover:text-teal-800 hover:underline"
                >
                  {item.actionLabel} &rarr;
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section
        aria-label="Synthetic data notice"
        className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950"
      >
        <p className="font-medium">Notice: Synthetic Test Data Only</p>
        <p className="mt-1 text-amber-900">
          This application is built for the JJCET 48-Hour Build Challenge (Option
          A). Do not enter real patient names, phone numbers, or clinical
          records.
        </p>
      </section>
    </div>
  );
}

