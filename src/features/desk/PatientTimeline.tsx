import { CheckCircle2, Clock } from 'lucide-react';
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
      done: true,
    },
    {
      label: 'Called',
      time: visit.called_at ? formatIstTime(visit.called_at) : 'Pending',
      done: Boolean(visit.called_at),
    },
    {
      label: 'Completed',
      time: visit.completed_at ? formatIstTime(visit.completed_at) : 'Pending',
      done: Boolean(visit.completed_at),
    },
  ];

  return (
    <ol
      className="grid gap-2.5 sm:grid-cols-3"
      aria-label="Visit lifecycle timeline"
    >
      {steps.map((step) => (
        <li
          key={step.label}
          className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs ${
            step.done
              ? 'border-[#C4D5BC] bg-[#DCE7D7]/45 text-[#182320]'
              : 'border-[#DCD8CE] bg-[#FAF8F4] text-[#4F5D57]'
          }`}
        >
          {step.done ? (
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-[#173D36]"
              aria-hidden="true"
            />
          ) : (
            <Clock
              className="h-4 w-4 shrink-0 text-[#7A8681]"
              aria-hidden="true"
            />
          )}
          <div>
            <span className="block font-semibold">{step.label}</span>
            <span className="mt-0.5 block tabular-nums">{step.time}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
