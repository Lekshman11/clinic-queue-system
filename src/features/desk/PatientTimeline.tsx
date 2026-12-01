import { formatIstTime } from '../../lib/time';
import type { DeskVisitRecord } from './deskTypes';

interface PatientTimelineProps {
  visit: DeskVisitRecord;
}

export function PatientTimeline({ visit }: PatientTimelineProps) {
  const steps = [
    {
      label: 'Registered',
      time: formatIstTime(visit.registered_at),
      completed: true,
    },
    {
      label: 'Called',
      time: visit.called_at ? formatIstTime(visit.called_at) : 'Pending',
      completed: Boolean(visit.called_at),
    },
    {
      label: 'Completed',
      time: visit.completed_at ? formatIstTime(visit.completed_at) : 'Pending',
      completed: Boolean(visit.completed_at),
    },
  ];

  return (
    <ol className="grid gap-2 sm:grid-cols-3" aria-label="Visit timeline">
      {steps.map((step) => (
        <li
          key={step.label}
          className={`rounded-lg border px-3 py-2 text-xs ${
            step.completed
              ? 'border-teal-200 bg-teal-50/50 text-slate-900'
              : 'border-slate-200 bg-slate-50 text-slate-500'
          }`}
        >
          <span className="block font-semibold">{step.label}</span>
          <span className="mt-0.5 block tabular-nums">{step.time}</span>
        </li>
      ))}
    </ol>
  );
}

