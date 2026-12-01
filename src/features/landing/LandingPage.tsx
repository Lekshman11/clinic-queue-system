import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';

const workflows = [
  {
    step: '01 · Front Desk',
    title: 'Walk-in Check-in & Token Issue',
    description:
      'Receptionists register walk-in patients, assign an active doctor, and issue an atomic clinic-wide daily queue number.',
  },
  {
    step: '02 · Doctor Workspace',
    title: 'Isolated Consultation Queue',
    description:
      'Each doctor sees only their own assigned patients, calls the next waiting token in queue order, and marks visits complete.',
  },
  {
    step: '03 · Waiting Room',
    title: 'Number-Only Live Display',
    description:
      'Patients follow their token number on a high-contrast waiting-room screen in English or Tamil without exposing personal details.',
  },
];

export function LandingPage() {
  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        <div className="max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="teal">ClinicFlow · Option A</Badge>
            <Badge tone="amber">Synthetic Demo Environment</Badge>
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Calm, predictable clinic queue management for two doctors.
          </h1>

          <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
            ClinicFlow coordinates walk-in patient registration at the front
            desk, isolated per-doctor consultation queues, and a privacy-safe,
            number-only waiting-room display.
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
              Open Public Display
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
            How ClinicFlow Works
          </h2>
          <p className="text-sm text-slate-500">
            Role-separated staff workflows with number-only public visibility.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {workflows.map((item) => (
            <Card key={item.title} className="space-y-2.5">
              <Badge tone="slate">{item.step}</Badge>
              <h3 className="text-base font-semibold text-slate-900">
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed text-slate-600">
                {item.description}
              </p>
            </Card>
          ))}
        </div>
      </section>

      <section
        aria-label="Synthetic data notice"
        className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950"
      >
        <p className="font-medium">Notice: Synthetic Demonstration Data Only</p>
        <p className="mt-1 text-amber-900">
          This application is built for the JJCET 48-Hour Build Challenge (Option
          A). Do not enter real patient names, phone numbers, or clinical
          records.
        </p>
      </section>
    </div>
  );
}
