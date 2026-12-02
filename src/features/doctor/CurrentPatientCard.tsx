import { Check, Clock, UserCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { formatIstTime, formatTokenNumber } from '../../lib/time';
import {
  computeElapsedSeconds,
  formatElapsedDuration,
} from './consultationTimer';
import type { DoctorVisitRecord } from './doctorTypes';

interface CurrentPatientCardProps {
  currentServing: DoctorVisitRecord | null;
  waitingCount: number;
  loading: boolean;
  actionPending: boolean;
  canCallNext: boolean;
  canComplete: boolean;
  onCallNext: () => void;
  onComplete: (visitId: string) => void;
}

export function CurrentPatientCard({
  currentServing,
  waitingCount,
  loading,
  actionPending,
  canCallNext,
  canComplete,
  onCallNext,
  onComplete,
}: CurrentPatientCardProps) {
  const calledAt = currentServing?.called_at ?? null;
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!calledAt) return;

    const syncNow = () => setNowMs(Date.now());
    const intervalId = window.setInterval(syncNow, 1000);
    window.addEventListener('focus', syncNow);
    document.addEventListener('visibilitychange', syncNow);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', syncNow);
      document.removeEventListener('visibilitychange', syncNow);
    };
  }, [calledAt]);

  const elapsedSeconds = computeElapsedSeconds(calledAt, nowMs);

  const statusTone = currentServing
    ? 'emerald'
    : waitingCount > 0
      ? 'teal'
      : 'slate';
  const statusText = currentServing
    ? 'Currently Serving'
    : waitingCount > 0
      ? 'Ready to Call'
      : 'Queue Empty';

  return (
    <Card className="overflow-hidden border-[#173D36]/25 bg-white p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE9E1] bg-[#FAF8F4] px-5 py-3.5">
        <div>
          <h2 className="font-heading text-base font-semibold text-[#182320]">
            Current Consultation
          </h2>
          <p className="text-xs text-[#4F5D57]">
            One patient in consultation at a time.
          </p>
        </div>
        <Badge tone={statusTone}>{statusText}</Badge>
      </div>

      <div className="space-y-4 p-5">
        {loading ? (
          <div
            className="space-y-3"
            role="status"
            aria-label="Loading consultation"
          >
            <div className="h-12 w-32 animate-pulse rounded bg-[#EAE6DC]" />
            <div className="h-5 w-48 animate-pulse rounded bg-[#F5F2EB]" />
          </div>
        ) : currentServing ? (
          <div className="space-y-3.5">
            <div className="flex flex-col gap-3 rounded-xl border border-[#C4D5BC] bg-[#173D36] p-4 text-[#F5F2EB] sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[11px] font-semibold tracking-widest text-[#DCE7D7]/80 uppercase">
                  Current Turn Token
                </p>
                <p
                  className="font-token mt-0.5 text-5xl font-bold tracking-tight text-[#D0E787]"
                  data-testid="doctor-current-token"
                >
                  {formatTokenNumber(currentServing.token_no)}
                </p>
              </div>
              <div className="min-w-0 space-y-1 sm:text-right">
                <p className="font-heading break-words text-lg font-semibold text-white">
                  {currentServing.patient_name}
                </p>
                <p className="text-xs text-[#DCE7D7]">
                  Age {currentServing.age} · {currentServing.mobile}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-lg border border-[#ECE9E1] bg-[#FAF8F4] px-3 py-2">
                <dt className="font-semibold text-[#4F5D57] uppercase">
                  Registered
                </dt>
                <dd className="mt-0.5 font-medium text-[#182320] tabular-nums">
                  {formatIstTime(currentServing.registered_at)}
                </dd>
              </div>
              <div className="rounded-lg border border-[#ECE9E1] bg-[#FAF8F4] px-3 py-2">
                <dt className="font-semibold text-[#4F5D57] uppercase">
                  Called
                </dt>
                <dd className="mt-0.5 font-medium text-[#182320] tabular-nums">
                  {formatIstTime(currentServing.called_at)}
                </dd>
              </div>
              <div className="rounded-lg border border-[#C4D5BC] bg-[#DCE7D7]/40 px-3 py-2">
                <dt className="flex items-center gap-1 font-semibold text-[#173D36] uppercase">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  Elapsed
                </dt>
                <dd
                  className="font-token mt-0.5 text-sm font-bold text-[#173D36]"
                  data-testid="consultation-timer"
                  aria-label="Consultation elapsed"
                >
                  {formatElapsedDuration(elapsedSeconds)}
                </dd>
              </div>
            </dl>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#DCD8CE] bg-[#FAF8F4] p-6 text-center">
            <p className="font-heading text-base font-semibold text-[#182320]">
              No patient currently in consultation
            </p>
            <p className="mt-1 text-xs text-[#4F5D57]">
              {waitingCount > 0
                ? `${waitingCount} patient${waitingCount === 1 ? '' : 's'} waiting in queue order.`
                : 'Your waiting queue is currently empty.'}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-2.5 border-t border-[#ECE9E1] pt-3.5 sm:flex-row">
          <Button
            variant={currentServing ? 'secondary' : 'primary'}
            onClick={onCallNext}
            disabled={!canCallNext}
            className="flex-1 py-2.5 text-sm sm:text-base"
          >
            <UserCheck className="h-4 w-4" aria-hidden="true" />
            {actionPending && !currentServing ? 'Calling...' : 'Call Next'}
          </Button>
          <Button
            variant={currentServing ? 'primary' : 'secondary'}
            onClick={() => {
              if (currentServing) onComplete(currentServing.id);
            }}
            disabled={!canComplete}
            className="flex-1 py-2.5 text-sm sm:text-base"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            {actionPending && currentServing ? 'Completing...' : 'Done'}
          </Button>
        </div>
      </div>
    </Card>
  );
}
