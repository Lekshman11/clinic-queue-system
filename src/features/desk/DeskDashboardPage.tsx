import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { formatIstDate, formatIstTime } from '../../lib/time';
import { DashboardStats } from './DashboardStats';
import type { RegisterVisitResult } from './deskTypes';
import { computeDeskStats } from './deskValidation';
import { PatientRegistrationForm } from './PatientRegistrationForm';
import { QueueTokenConfirmation } from './QueueTokenConfirmation';
import { TodayPatientsTable } from './TodayPatientsTable';
import { useDeskDashboard } from './useDeskDashboard';

export function DeskDashboardPage() {
  const {
    doctors,
    visits,
    loading,
    refreshing,
    errorMessage,
    staleWarning,
    lastUpdatedAt,
    refreshNow,
  } = useDeskDashboard();

  const [confirmation, setConfirmation] = useState<RegisterVisitResult | null>(
    null,
  );

  const stats = useMemo(() => computeDeskStats(visits), [visits]);

  const confirmedDoctorLabel = useMemo(() => {
    if (!confirmation) return '';
    return (
      doctors.find((d) => d.id === confirmation.doctor_id)?.display_label ??
      'Assigned Doctor'
    );
  }, [confirmation, doctors]);

  async function handleRegistered(result: RegisterVisitResult) {
    setConfirmation(result);
    await refreshNow();
  }

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Front Desk Workspace
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Clinic Business Date (IST):{' '}
            <span className="font-medium text-slate-900">
              {formatIstDate()}
            </span>
            {lastUpdatedAt ? (
              <span className="ml-2 text-xs text-slate-500">
                · Updated {formatIstTime(lastUpdatedAt)}
              </span>
            ) : null}
          </p>
        </div>

        <Link
          to="/display"
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 shadow-xs transition-colors hover:bg-slate-50"
        >
          Open Public Display &rarr;
        </Link>
      </div>

      {staleWarning ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900"
          role="status"
        >
          <span>{staleWarning}</span>
          <button
            type="button"
            onClick={() => void refreshNow()}
            className="underline hover:text-amber-950"
          >
            Retry now
          </button>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
          role="alert"
        >
          <span>{errorMessage}</span>
          <Button variant="secondary" onClick={() => void refreshNow()}>
            Retry
          </Button>
        </div>
      ) : null}

      <DashboardStats stats={stats} loading={loading} />

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-5 lg:col-span-4">
          {confirmation ? (
            <QueueTokenConfirmation
              confirmation={confirmation}
              doctorLabel={confirmedDoctorLabel}
              onRegisterNext={() => setConfirmation(null)}
            />
          ) : (
            <PatientRegistrationForm
              doctors={doctors}
              doctorsLoading={loading && doctors.length === 0}
              onRegistered={handleRegistered}
            />
          )}
        </div>

        <div className="lg:col-span-8">
          <TodayPatientsTable
            visits={visits}
            doctors={doctors}
            loading={loading}
            refreshing={refreshing}
            onRefresh={() => void refreshNow()}
          />
        </div>
      </div>
    </div>
  );
}

