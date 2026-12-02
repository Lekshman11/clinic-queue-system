import { Activity } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { formatTokenNumber } from '../../lib/time';
import {
  computeAverageWaitTime,
  computeCompletionRate,
  computeDoctorWorkload,
  computeHourlyArrivalsIst,
  computeLongestCurrentWait,
  formatWaitDuration,
} from './clinicPulseAnalytics';
import type { DeskDoctorOption, DeskVisitRecord } from './deskTypes';

interface ClinicPulseSectionProps {
  visits: DeskVisitRecord[];
  doctors: DeskDoctorOption[];
  loading: boolean;
}

export function ClinicPulseSection({
  visits,
  doctors,
  loading,
}: ClinicPulseSectionProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 15_000);
    return () => window.clearInterval(id);
  }, []);

  const avgWait = useMemo(() => computeAverageWaitTime(visits), [visits]);
  const completion = useMemo(() => computeCompletionRate(visits), [visits]);
  const hourly = useMemo(() => computeHourlyArrivalsIst(visits), [visits]);
  const workload = useMemo(
    () => computeDoctorWorkload(visits, doctors),
    [visits, doctors],
  );
  const longestWait = useMemo(
    () => computeLongestCurrentWait(visits, nowMs),
    [visits, nowMs],
  );

  const maxHourlyCount = useMemo(
    () => Math.max(1, ...hourly.map((b) => b.count)),
    [hourly],
  );

  const maxDoctorTotal = useMemo(
    () => Math.max(1, ...workload.map((d) => d.total)),
    [workload],
  );

  return (
    <section
      aria-labelledby="clinic-pulse-heading"
      className="space-y-4 border-t border-[#DCD8CE] pt-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#DCE7D7] text-[#173D36]">
            <Activity className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="clinic-pulse-heading"
              className="font-heading text-lg font-bold text-[#182320]"
            >
              Clinic Pulse
            </h2>
            <p className="text-xs text-[#4F5D57]">
              Live operational analytics derived from today&apos;s authorized
              visits (IST).
            </p>
          </div>
        </div>
      </div>

      {/* Top KPI Row */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs font-semibold tracking-wider text-[#4F5D57] uppercase">
            Average Wait Time
          </p>
          {loading ? (
            <div className="mt-2 h-8 w-24 animate-pulse rounded bg-[#EAE6DC]" />
          ) : avgWait ? (
            <>
              <p className="font-token mt-1.5 text-2xl font-bold text-[#173D36]">
                {formatWaitDuration(avgWait.averageSeconds)}
              </p>
              <p className="mt-1 text-xs text-[#4F5D57]">
                From {avgWait.sampleSize} called visit
                {avgWait.sampleSize === 1 ? '' : 's'}
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-[#4F5D57]">
              No patients called yet today.
            </p>
          )}
        </Card>

        <Card className="p-5">
          <p className="text-xs font-semibold tracking-wider text-[#4F5D57] uppercase">
            Completion Rate
          </p>
          {loading ? (
            <div className="mt-2 h-8 w-20 animate-pulse rounded bg-[#EAE6DC]" />
          ) : completion.total > 0 ? (
            <>
              <p className="font-token mt-1.5 text-2xl font-bold text-[#173D36]">
                {completion.percentage}%
              </p>
              <p className="mt-1 text-xs text-[#4F5D57]">
                {completion.completed} / {completion.total} visits completed
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-[#4F5D57]">
              0 / 0 visits completed today.
            </p>
          )}
        </Card>

        <Card className="p-5">
          <p className="text-xs font-semibold tracking-wider text-[#4F5D57] uppercase">
            Longest Current Elapsed Wait
          </p>
          {loading ? (
            <div className="mt-2 h-8 w-24 animate-pulse rounded bg-[#EAE6DC]" />
          ) : longestWait ? (
            <>
              <p className="font-token mt-1.5 text-2xl font-bold text-[#9D4E2E]">
                {formatWaitDuration(longestWait.elapsedSeconds)}
              </p>
              <p className="mt-1 text-xs text-[#4F5D57]">
                Elapsed wait for Token {formatTokenNumber(longestWait.tokenNo)}
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-[#4F5D57]">
              No patients currently waiting.
            </p>
          )}
        </Card>
      </div>

      {/* Charts Row: Hourly Arrivals + Doctor Workload */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <div>
            <h3 className="font-heading text-base font-semibold text-[#182320]">
              Hourly Patient Arrivals (IST)
            </h3>
            <p className="text-xs text-[#4F5D57]">
              Registrations grouped by Asia/Kolkata arrival hour.
            </p>
          </div>

          {loading ? (
            <div className="h-36 animate-pulse rounded-lg bg-[#F5F2EB]" />
          ) : hourly.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#DCD8CE] bg-[#FAF8F4] p-6 text-center text-xs text-[#4F5D57]">
              No hourly arrival data recorded today yet.
            </div>
          ) : (
            <>
              <div
                className="flex h-36 items-end gap-2 border-b border-[#DCD8CE] pt-4 pb-2"
                role="img"
                aria-label="Hourly patient arrivals bar chart"
              >
                {hourly.map((bucket) => {
                  const pct = Math.round((bucket.count / maxHourlyCount) * 100);
                  return (
                    <div
                      key={bucket.hour24}
                      className="flex flex-1 flex-col items-center justify-end gap-1.5 h-full"
                    >
                      <span className="font-token text-[11px] font-bold text-[#182320]">
                        {bucket.count}
                      </span>
                      <div className="flex w-full flex-1 items-end justify-center">
                        <div
                          className="w-full max-w-[32px] rounded-t-md bg-[#173D36] transition-all"
                          style={{
                            height: bucket.count > 0 ? `${Math.max(12, pct)}%` : '3px',
                            opacity: bucket.count > 0 ? 1 : 0.2,
                          }}
                        />
                      </div>
                      <span className="text-[10px] font-medium text-[#4F5D57] whitespace-nowrap">
                        {bucket.label}
                      </span>
                    </div>
                  );
                })}
              </div>
              <table className="sr-only">
                <caption>Hourly patient arrivals in IST</caption>
                <thead>
                  <tr>
                    <th>Hour</th>
                    <th>Registrations</th>
                  </tr>
                </thead>
                <tbody>
                  {hourly.map((b) => (
                    <tr key={b.hour24}>
                      <td>{b.label}</td>
                      <td>{b.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </Card>

        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-heading text-base font-semibold text-[#182320]">
                Doctor Workload
              </h3>
              <p className="text-xs text-[#4F5D57]">
                Waiting, serving, and completed counts per doctor.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#4F5D57]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#C77C59]" />
                Waiting
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#173D36]" />
                Serving
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#8DB596]" />
                Completed
              </span>
            </div>
          </div>

          {loading ? (
            <div className="h-36 animate-pulse rounded-lg bg-[#F5F2EB]" />
          ) : workload.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#DCD8CE] bg-[#FAF8F4] p-6 text-center text-xs text-[#4F5D57]">
              No active doctors found.
            </div>
          ) : (
            <div className="space-y-4">
              {workload.map((item) => {
                const wPct = (item.waiting / maxDoctorTotal) * 100;
                const sPct = (item.serving / maxDoctorTotal) * 100;
                const cPct = (item.completed / maxDoctorTotal) * 100;

                return (
                  <div key={item.doctorId} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#182320]">
                        {item.doctorLabel}
                      </span>
                      <span className="text-[#4F5D57] tabular-nums">
                        Waiting: {item.waiting} · Serving: {item.serving} ·
                        Completed: {item.completed}
                      </span>
                    </div>
                    <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-[#F5F2EB]">
                      {item.waiting > 0 ? (
                        <div
                          className="bg-[#C77C59]"
                          style={{ width: `${wPct}%` }}
                          title={`Waiting: ${item.waiting}`}
                        />
                      ) : null}
                      {item.serving > 0 ? (
                        <div
                          className="bg-[#173D36]"
                          style={{ width: `${sPct}%` }}
                          title={`Serving: ${item.serving}`}
                        />
                      ) : null}
                      {item.completed > 0 ? (
                        <div
                          className="bg-[#8DB596]"
                          style={{ width: `${cPct}%` }}
                          title={`Completed: ${item.completed}`}
                        />
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </section>
  );
}

