import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Languages,
  Monitor,
  ShieldCheck,
  Stethoscope,
  Volume2,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const workflowSteps = [
  {
    number: '01',
    icon: ClipboardCheck,
    title: 'Register at the front desk',
    description:
      'Receptionists enter walk-in details, select the assigned doctor, and issue a unique clinic-wide daily token.',
  },
  {
    number: '02',
    icon: Monitor,
    title: 'Follow your queue token',
    description:
      'Patients watch the number-only waiting-room screen in English or Tamil as consultations progress.',
  },
  {
    number: '03',
    icon: Stethoscope,
    title: 'Meet your assigned doctor',
    description:
      'Doctors work from an isolated queue, calling the next waiting patient in order and marking visits complete.',
  },
];

const capabilities = [
  {
    icon: CheckCircle2,
    title: 'Automatic queue tokens',
    detail:
      'Clinic-wide daily numbers start at 1 each IST morning and commit atomically inside PostgreSQL.',
  },
  {
    icon: Stethoscope,
    title: 'Separate doctor workspaces',
    detail:
      'Each doctor sees only their own assigned patients, with at most one active consultation at a time.',
  },
  {
    icon: Monitor,
    title: 'Live waiting-room display',
    detail:
      'Dedicated anonymous screen polling every two seconds with clear reconnection and empty states.',
  },
  {
    icon: Languages,
    title: 'English and Tamil',
    detail:
      'Patients can switch the waiting-room display between English and தமிழ் without interrupting live updates.',
  },
  {
    icon: Volume2,
    title: 'Optional voice announcements',
    detail:
      'Waiting-room screens can announce newly called tokens in English or Tamil using browser speech synthesis when enabled.',
  },
  {
    icon: Activity,
    title: 'Clinic Pulse operations view',
    detail:
      'Front-desk staff see live average wait times, completion rate, hourly IST arrivals, and doctor workload.',
  },
  {
    icon: Clock,
    title: 'Live consultation timer',
    detail:
      'Doctors see elapsed consultation time derived from the authoritative database call timestamp.',
  },
  {
    icon: ShieldCheck,
    title: 'Database-enforced privacy',
    detail:
      'Row Level Security and constrained functions prevent public exposure of patient names, ages, or mobile numbers.',
  },
];

export function LandingPage() {
  return (
    <div className="space-y-16 sm:space-y-20">
      {/* Asymmetric Editorial Hero */}
      <section className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-md border border-[#C4D5BC] bg-[#DCE7D7] px-3 py-1 text-xs font-semibold tracking-wide text-[#173D36] uppercase">
            MuraiCare · Every turn matters
          </div>

          <h1 className="font-heading text-4xl font-bold tracking-tight text-[#182320] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
            Less waiting. More caring.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-[#4F5D57] sm:text-lg">
            An orderly clinic queue system for two-doctor practices—pairing a
            focused front-desk check-in, isolated consultation queues, and a
            number-only waiting-room display.
          </p>

          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
            <Link
              to="/login"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#173D36] px-6 py-3 text-sm font-semibold text-[#F5F2EB] transition-colors hover:bg-[#112E29]"
            >
              Staff Sign-in
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/display"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#DCD8CE] bg-white px-6 py-3 text-sm font-semibold text-[#182320] transition-colors hover:bg-[#FAF8F4]"
            >
              <Monitor className="h-4 w-4 text-[#173D36]" aria-hidden="true" />
              View Live Queue
            </Link>
          </div>
        </div>

        {/* Original Editorial Queue Motif Illustration (Clearly marked illustrative) */}
        <div className="lg:col-span-5">
          <figure className="rounded-2xl border border-[#173D36]/15 bg-[#173D36] p-6 text-[#F5F2EB]">
            <div className="flex items-center justify-between border-b border-white/10 pb-3 text-xs text-[#DCE7D7]">
              <span className="font-semibold tracking-wider uppercase">
                Turn Progression
              </span>
              <span className="rounded bg-white/10 px-2 py-0.5 text-[11px]">
                Sample Illustration
              </span>
            </div>

            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between rounded-xl bg-white/10 px-4 py-3">
                <div>
                  <span className="block text-[11px] tracking-wider text-[#DCE7D7]/80 uppercase">
                    Now Serving · Doctor 1
                  </span>
                  <span className="font-token mt-0.5 block text-3xl font-bold text-[#D0E787]">
                    014
                  </span>
                </div>
                <span className="rounded-md bg-[#D0E787] px-2.5 py-1 text-xs font-semibold text-[#173D36]">
                  In Consultation
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                {['015', '016', '017'].map((num, idx) => (
                  <div
                    key={num}
                    className="rounded-lg border border-white/15 bg-white/5 px-3 py-2.5"
                  >
                    <span className="block text-[10px] text-[#DCE7D7]/70 uppercase">
                      {idx === 0 ? 'Next' : `Wait ${idx + 1}`}
                    </span>
                    <span className="font-token mt-0.5 block text-lg font-bold text-[#F5F2EB]">
                      {num}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <figcaption className="mt-4 border-t border-white/10 pt-3 text-xs text-[#DCE7D7]/80">
              Illustrative queue state. Public screens display token numbers
              only—never patient names or phone numbers.
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Three-Step Workflow */}
      <section id="how-it-works" className="scroll-mt-8 space-y-6 border-t border-[#DCD8CE] pt-12">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold tracking-wider text-[#173D36] uppercase">
            How It Works
          </p>
          <h2 className="font-heading text-2xl font-bold tracking-tight text-[#182320] sm:text-3xl">
            Three clear turns from arrival to consultation.
          </h2>
        </div>

        <ol className="grid gap-6 md:grid-cols-3">
          {workflowSteps.map((step) => {
            const Icon = step.icon;
            return (
              <li
                key={step.number}
                className="flex flex-col justify-between rounded-xl border border-[#DCD8CE] bg-white p-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#DCE7D7] text-[#173D36]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-token text-sm font-bold text-[#4F5D57]">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="font-heading text-lg font-semibold text-[#182320]">
                    {step.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#4F5D57]">
                    {step.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Verified Capabilities & Privacy */}
      <section id="capabilities" className="scroll-mt-8 space-y-6 border-t border-[#DCD8CE] pt-12">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold tracking-wider text-[#173D36] uppercase">
            Architecture &amp; Privacy
          </p>
          <h2 className="font-heading text-2xl font-bold tracking-tight text-[#182320] sm:text-3xl">
            Built for reliable daily clinic operations.
          </h2>
        </div>

        <div className="divide-y divide-[#DCD8CE] rounded-xl border border-[#DCD8CE] bg-white">
          {capabilities.map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.title}
                className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:gap-6 sm:px-6"
              >
                <div className="flex items-center gap-3 sm:w-72 sm:shrink-0">
                  <Icon
                    className="h-5 w-5 shrink-0 text-[#173D36]"
                    aria-hidden="true"
                  />
                  <h3 className="font-heading text-sm font-semibold text-[#182320]">
                    {cap.title}
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-[#4F5D57]">
                  {cap.detail}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Synthetic Demonstration Notice */}
      <section
        aria-label="Synthetic demonstration notice"
        className="rounded-xl border border-[#E7C6B3] bg-[#FBF2EC] p-5 text-sm text-[#6E361E]"
      >
        <p className="font-semibold">Synthetic Demonstration Environment</p>
        <p className="mt-1 leading-relaxed">
          MuraiCare is built for the JJCET 48-Hour Build Challenge (Option A).
          Use fictional test data only—do not enter real patient names, mobile
          numbers, or clinical records.
        </p>
      </section>
    </div>
  );
}
