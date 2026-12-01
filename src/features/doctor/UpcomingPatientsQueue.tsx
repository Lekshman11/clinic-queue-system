import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { formatIstTime, formatTokenNumber } from '../../lib/time';
import type { DoctorVisitRecord } from './doctorTypes';

interface UpcomingPatientsQueueProps {
  waitingQueue: DoctorVisitRecord[];
  loading: boolean;
}

export function UpcomingPatientsQueue({
  waitingQueue,
  loading,
}: UpcomingPatientsQueueProps) {
  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Waiting Queue (FIFO)
          </h2>
          <p className="text-xs text-slate-500">
            Ordered by token number ascending.
          </p>
        </div>
        <Badge tone="amber">{waitingQueue.length} waiting</Badge>
      </div>

      {loading ? (
        <div className="space-y-2.5" role="status" aria-label="Loading waiting queue">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-12 w-full animate-pulse rounded-lg bg-slate-100"
            />
          ))}
        </div>
      ) : waitingQueue.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
          <p className="text-sm font-medium text-slate-800">
            No waiting patients assigned to you.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            New registrations assigned by the front desk will appear here.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {waitingQueue.map((visit, index) => (
            <li
              key={visit.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div className="flex items-center gap-3">
                <span className="inline-flex min-h-[36px] min-w-[56px] items-center justify-center rounded-lg border border-amber-200 bg-amber-50 px-2.5 text-sm font-bold text-amber-900 tabular-nums">
                  {formatTokenNumber(visit.token_no)}
                </span>
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {visit.patient_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    Age {visit.age} · {visit.mobile}
                  </p>
                </div>
              </div>

              <div className="text-right text-xs text-slate-500">
                {index === 0 ? (
                  <Badge tone="teal">Next in FIFO</Badge>
                ) : null}
                <span className="mt-1 block tabular-nums">
                  Reg {formatIstTime(visit.registered_at)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

