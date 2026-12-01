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
  return (
    <Card className="border-teal-200 bg-white space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Current Consultation
          </h2>
          <p className="text-xs text-slate-500">
            At most one patient can be in service at a time.
          </p>
        </div>
        <Badge tone={currentServing ? 'teal' : 'slate'}>
          {currentServing ? 'Serving Now' : 'Idle'}
        </Badge>
      </div>

      {loading ? (
        <div className="space-y-3" role="status" aria-label="Loading consultation">
          <div className="h-12 w-32 animate-pulse rounded bg-slate-200" />
          <div className="h-5 w-48 animate-pulse rounded bg-slate-100" />
        </div>
      ) : currentServing ? (
        <div className="space-y-5">
          <div className="flex flex-col gap-4 rounded-xl border border-teal-200 bg-teal-50/40 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider text-teal-800 uppercase">
                Current Token
              </p>
              <p
                className="mt-1 text-5xl font-bold tracking-tight text-teal-700 tabular-nums"
                data-testid="doctor-current-token"
              >
                {formatTokenNumber(currentServing.token_no)}
              </p>
            </div>
            <div className="space-y-1 sm:text-right">
              <p className="text-lg font-semibold text-slate-900">
                {currentServing.patient_name}
              </p>
              <p className="text-sm text-slate-600">
                Age {currentServing.age} · {currentServing.mobile}
              </p>
            </div>
          </div>

          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-slate-500 uppercase">
                Registered (IST)
              </dt>
              <dd className="mt-0.5 font-medium text-slate-800 tabular-nums">
                {formatIstTime(currentServing.registered_at)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500 uppercase">
                Called (IST)
              </dt>
              <dd className="mt-0.5 font-medium text-slate-800 tabular-nums">
                {formatIstTime(currentServing.called_at)}
              </dd>
            </div>
          </dl>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
          <p className="text-sm font-medium text-slate-800">
            No patient currently in consultation.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {waitingCount > 0
              ? `${waitingCount} patient${waitingCount === 1 ? '' : 's'} waiting in queue order.`
              : 'Your waiting queue is currently empty.'}
          </p>
        </div>
      )}

      <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row">
        <Button
          variant={currentServing ? 'secondary' : 'primary'}
          onClick={onCallNext}
          disabled={!canCallNext}
          className="flex-1 py-3 text-base"
        >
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
          {actionPending && currentServing ? 'Completing...' : 'Done'}
        </Button>
      </div>
    </Card>
  );
}

