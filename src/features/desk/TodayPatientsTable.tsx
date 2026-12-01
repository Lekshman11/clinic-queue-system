import { Fragment, useMemo, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { formatIstTime, formatTokenNumber } from '../../lib/time';
import type { VisitStatus } from '../../types/queue';
import type {
  DeskDoctorOption,
  DeskFilters,
  DeskVisitRecord,
} from './deskTypes';
import { filterDeskVisits } from './deskValidation';
import { PatientTimeline } from './PatientTimeline';

interface TodayPatientsTableProps {
  visits: DeskVisitRecord[];
  doctors: DeskDoctorOption[];
  loading: boolean;
  refreshing: boolean;
  onRefresh: () => void;
}

const statusMeta: Record<
  VisitStatus,
  { label: string; tone: 'amber' | 'teal' | 'emerald' }
> = {
  waiting: { label: 'Waiting', tone: 'amber' },
  serving: { label: 'Serving', tone: 'teal' },
  completed: { label: 'Completed', tone: 'emerald' },
};

const INITIAL_FILTERS: DeskFilters = {
  search: '',
  doctorId: 'all',
  status: 'all',
};

export function TodayPatientsTable({
  visits,
  doctors,
  loading,
  refreshing,
  onRefresh,
}: TodayPatientsTableProps) {
  const [filters, setFilters] = useState<DeskFilters>(INITIAL_FILTERS);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const doctorMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of doctors) {
      map.set(d.id, d.display_label);
    }
    return map;
  }, [doctors]);

  const filteredVisits = useMemo(
    () => filterDeskVisits(visits, filters),
    [visits, filters],
  );

  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.doctorId !== 'all' ||
    filters.status !== 'all';

  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Today&apos;s Patient History
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Showing {filteredVisits.length} of {visits.length} visits today (IST)
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={onRefresh}
          disabled={loading || refreshing}
          className="px-3.5"
        >
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <label htmlFor="desk-search" className="sr-only">
            Search by patient name or token
          </label>
          <input
            id="desk-search"
            type="search"
            placeholder="Search name or token (e.g. 001)..."
            value={filters.search}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, search: e.target.value }))
            }
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="desk-filter-doctor" className="sr-only">
            Filter by doctor
          </label>
          <select
            id="desk-filter-doctor"
            value={filters.doctorId}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, doctorId: e.target.value }))
            }
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          >
            <option value="all">All Doctors</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.display_label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="desk-filter-status" className="sr-only">
            Filter by status
          </label>
          <select
            id="desk-filter-status"
            value={filters.status}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                status: e.target.value as DeskFilters['status'],
              }))
            }
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="waiting">Waiting</option>
            <option value="serving">Serving</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      {hasActiveFilters ? (
        <div>
          <Button
            variant="ghost"
            onClick={() => setFilters(INITIAL_FILTERS)}
            className="px-3 text-xs"
          >
            Clear filters
          </Button>
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-3" role="status" aria-label="Loading visits">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-14 w-full animate-pulse rounded-lg bg-slate-100"
            />
          ))}
        </div>
      ) : filteredVisits.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
          <p className="text-sm font-medium text-slate-800">
            {visits.length === 0
              ? 'No patients registered today yet.'
              : 'No patients match the current filters.'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {visits.length === 0
              ? 'Use the registration form to issue the first queue token.'
              : 'Adjust search or clear filters to view all today’s visits.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3 pr-4 whitespace-nowrap">Token</th>
                  <th className="min-w-[160px] py-3 pr-4">Patient</th>
                  <th className="py-3 pr-4 whitespace-nowrap">Age</th>
                  <th className="py-3 pr-4 whitespace-nowrap">Mobile</th>
                  <th className="min-w-[110px] py-3 pr-4 whitespace-nowrap">Doctor</th>
                  <th className="py-3 pr-4 whitespace-nowrap">Status</th>
                  <th className="py-3 pr-4 whitespace-nowrap">Registered</th>
                  <th className="py-3 pr-4 whitespace-nowrap">Called</th>
                  <th className="py-3 pr-4 whitespace-nowrap">Completed</th>
                  <th className="py-3 text-right whitespace-nowrap">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredVisits.map((visit) => {
                  const meta = statusMeta[visit.status];
                  const isExpanded = expandedId === visit.id;
                  const doctorLabel =
                    doctorMap.get(visit.doctor_id) ?? 'Assigned Doctor';

                  return (
                    <Fragment key={visit.id}>
                      <tr className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-4 font-semibold whitespace-nowrap text-teal-800 tabular-nums">
                          {formatTokenNumber(visit.token_no)}
                        </td>
                        <td className="py-3.5 pr-4 font-medium text-slate-900">
                          {visit.patient_name}
                        </td>
                        <td className="py-3.5 pr-4 whitespace-nowrap text-slate-700 tabular-nums">
                          {visit.age}
                        </td>
                        <td className="py-3.5 pr-4 whitespace-nowrap text-slate-700 tabular-nums">
                          {visit.mobile}
                        </td>
                        <td className="py-3.5 pr-4 whitespace-nowrap text-slate-700">
                          {doctorLabel}
                        </td>
                        <td className="py-3.5 pr-4 whitespace-nowrap">
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                        </td>
                        <td className="py-3.5 pr-4 text-xs whitespace-nowrap text-slate-700 tabular-nums">
                          {formatIstTime(visit.registered_at)}
                        </td>
                        <td className="py-3.5 pr-4 text-xs whitespace-nowrap text-slate-700 tabular-nums">
                          {formatIstTime(visit.called_at)}
                        </td>
                        <td className="py-3.5 pr-4 text-xs whitespace-nowrap text-slate-700 tabular-nums">
                          {formatIstTime(visit.completed_at)}
                        </td>
                        <td className="py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId(isExpanded ? null : visit.id)
                            }
                            aria-expanded={isExpanded}
                            className="min-h-[36px] rounded px-2 text-xs font-medium text-teal-700 hover:bg-teal-50 hover:text-teal-800"
                          >
                            {isExpanded ? 'Hide' : 'Timeline'}
                          </button>
                        </td>
                      </tr>
                      {isExpanded ? (
                        <tr className="bg-slate-50/60">
                          <td colSpan={10} className="px-3 py-3">
                            <PatientTimeline visit={visit} />
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="space-y-3 md:hidden">
            {filteredVisits.map((visit) => {
              const meta = statusMeta[visit.status];
              const isExpanded = expandedId === visit.id;
              const doctorLabel =
                doctorMap.get(visit.doctor_id) ?? 'Assigned Doctor';

              return (
                <div
                  key={visit.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold text-teal-700 tabular-nums">
                        Token {formatTokenNumber(visit.token_no)}
                      </span>
                      <p className="text-sm font-semibold text-slate-900">
                        {visit.patient_name}
                      </p>
                      <p className="text-xs text-slate-600">
                        Age {visit.age} · {visit.mobile} · {doctorLabel}
                      </p>
                    </div>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
                    <div>
                      <span className="block text-[11px] text-slate-400">
                        Registered
                      </span>
                      <span className="tabular-nums">
                        {formatIstTime(visit.registered_at)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-slate-400">
                        Called
                      </span>
                      <span className="tabular-nums">
                        {formatIstTime(visit.called_at)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-slate-400">
                        Completed
                      </span>
                      <span className="tabular-nums">
                        {formatIstTime(visit.completed_at)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : visit.id)}
                    aria-expanded={isExpanded}
                    className="inline-flex min-h-[44px] items-center text-xs font-medium text-teal-700 hover:underline"
                  >
                    {isExpanded ? 'Hide timeline' : 'View timeline'}
                  </button>

                  {isExpanded ? <PatientTimeline visit={visit} /> : null}
                </div>
              );
            })}
          </div>
        </>
      )}
    </Card>
  );
}

