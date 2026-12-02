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
          <h2 className="font-heading text-lg font-semibold text-[#182320]">
            Waiting Queue
          </h2>
          <p className="text-xs text-[#4F5D57]">
            Patients are called in queue order.
          </p>
        </div>
        <Badge tone="amber">{waitingQueue.length} waiting</Badge>
      </div>

      {loading ? (
        <div
          className="space-y-2.5"
          role="status"
          aria-label="Loading waiting queue"
        >
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-12 w-full animate-pulse rounded-lg bg-[#F5F2EB]"
            />
          ))}
        </div>
      ) : waitingQueue.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#DCD8CE] bg-[#FAF8F4] p-6 text-center">
          <p className="text-sm font-medium text-[#182320]">
            No waiting patients assigned to you.
          </p>
          <p className="mt-1 text-xs text-[#4F5D57]">
            New registrations assigned by the front desk will appear here.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[#ECE9E1]">
          {waitingQueue.map((visit, index) => (
            <li
              key={visit.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div className="flex items-center gap-3">
                <span className="font-token inline-flex min-h-[38px] min-w-[58px] items-center justify-center rounded-lg border border-[#E7C6B3] bg-[#FBF2EC] px-2.5 text-sm font-bold text-[#8F4A2B]">
                  {formatTokenNumber(visit.token_no)}
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#182320]">
                    {visit.patient_name}
                  </p>
                  <p className="text-xs text-[#4F5D57]">
                    Age {visit.age} · {visit.mobile}
                  </p>
                </div>
              </div>

              <div className="text-right text-xs text-[#4F5D57]">
                {index === 0 ? (
                  <Badge tone="teal">Next in Queue</Badge>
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
