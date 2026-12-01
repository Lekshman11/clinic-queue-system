import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { formatIstTime, formatTokenNumber } from '../../lib/time';
import type { DoctorVisitRecord } from './doctorTypes';

interface DoctorPatientHistoryProps {
  completedHistory: DoctorVisitRecord[];
  loading: boolean;
}

export function DoctorPatientHistory({
  completedHistory,
  loading,
}: DoctorPatientHistoryProps) {
  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Completed Today
          </h2>
          <p className="text-xs text-slate-500">
            Completed consultations for your queue today (IST).
          </p>
        </div>
        <Badge tone="emerald">{completedHistory.length} completed</Badge>
      </div>

      {loading ? (
        <div className="space-y-2.5" role="status" aria-label="Loading completed visits">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-12 w-full animate-pulse rounded-lg bg-slate-100"
            />
          ))}
        </div>
      ) : completedHistory.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
          <p className="text-sm font-medium text-slate-800">
            No completed consultations today yet.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-2.5 pr-3">Token</th>
                  <th className="py-2.5 pr-3">Patient</th>
                  <th className="py-2.5 pr-3">Registered</th>
                  <th className="py-2.5 pr-3">Called</th>
                  <th className="py-2.5">Completed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {completedHistory.map((visit) => (
                  <tr key={visit.id}>
                    <td className="py-2.5 pr-3 font-semibold text-emerald-800 tabular-nums">
                      {formatTokenNumber(visit.token_no)}
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-slate-900">
                      {visit.patient_name}
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-slate-600 tabular-nums">
                      {formatIstTime(visit.registered_at)}
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-slate-600 tabular-nums">
                      {formatIstTime(visit.called_at)}
                    </td>
                    <td className="py-2.5 text-xs text-slate-600 tabular-nums">
                      {formatIstTime(visit.completed_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-2.5 sm:hidden">
            {completedHistory.map((visit) => (
              <li
                key={visit.id}
                className="rounded-lg border border-slate-200 p-3 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-emerald-800 tabular-nums">
                    Token {formatTokenNumber(visit.token_no)}
                  </span>
                  <span className="font-medium text-slate-900">
                    {visit.patient_name}
                  </span>
                </div>
                <p className="text-slate-600 tabular-nums">
                  Reg {formatIstTime(visit.registered_at)} · Called{' '}
                  {formatIstTime(visit.called_at)} · Done{' '}
                  {formatIstTime(visit.completed_at)}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

