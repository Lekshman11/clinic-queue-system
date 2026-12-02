import { Check, UserCheck } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { formatIstTime, formatTokenNumber } from '../../lib/time';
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
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE9E1] bg-[#FAF8F4] px-6 py-4">
        <div>
          <h2 className="font-heading text-lg font-semibold text-[#182320]">
            Current Consultation
          </h2>
          <p className="text-xs text-[#4F5D57]">
            One patient in consultation at a time.
          </p>
        </div>
        <Badge tone={statusTone}>{statusText}</Badge>
      </div>

      <div className="space-y-6 p-6">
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
          <div className="space-y-5">
            <div className="flex flex-col gap-4 rounded-xl border border-[#C4D5BC] bg-[#173D36] p-5 text-[#F5F2EB] sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[11px] font-semibold tracking-widest text-[#DCE7D7]/80 uppercase">
                  Current Turn Token
                </p>
                <p
                  className="font-token mt-1 text-5xl font-bold tracking-tight text-[#D0E787] sm:text-6xl"
                  data-testid="doctor-current-token"
                >
                  {formatTokenNumber(currentServing.token_no)}
                </p>
              </div>
              <div className="space-y-1 sm:text-right">
                <p className="font-heading text-xl font-semibold text-white">
                  {currentServing.patient_name}
                </p>
                <p className="text-sm text-[#DCE7D7]">
                  Age {currentServing.age} · {currentServing.mobile}
                </p>
              </div>
            </div>

            {/* Timestamps + reserved slot for future consultation timer */}
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-lg border border-[#ECE9E1] bg-[#FAF8F4] px-3.5 py-2.5">
                <dt className="text-[11px] font-semibold text-[#4F5D57] uppercase">
                  Registered (IST)
                </dt>
                <dd className="mt-0.5 font-medium text-[#182320] tabular-nums">
                  {formatIstTime(currentServing.registered_at)}
                </dd>
              </div>
              <div className="rounded-lg border border-[#ECE9E1] bg-[#FAF8F4] px-3.5 py-2.5">
                <dt className="text-[11px] font-semibold text-[#4F5D57] uppercase">
                  Called (IST)
                </dt>
                <dd className="mt-0.5 font-medium text-[#182320] tabular-nums">
                  {formatIstTime(currentServing.called_at)}
                </dd>
              </div>
            </dl>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#DCD8CE] bg-[#FAF8F4] p-7 text-center">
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

        <div className="flex flex-col gap-3 border-t border-[#ECE9E1] pt-4 sm:flex-row">
          <Button
            variant={currentServing ? 'secondary' : 'primary'}
            onClick={onCallNext}
            disabled={!canCallNext}
            className="flex-1 py-3 text-base"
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
            className="flex-1 py-3 text-base"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            {actionPending && currentServing ? 'Completing...' : 'Done'}
          </Button>
        </div>
      </div>
    </Card>
  );
}
