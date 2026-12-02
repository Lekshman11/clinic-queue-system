import { useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { formatIstDate, formatIstTime } from '../../lib/time';
import { ClinicPulseSection } from './ClinicPulseSection';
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
      <div className="flex flex-col gap-2 border-b border-[#DCD8CE] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#173D36] uppercase">
            Front Desk Command Center
          </p>
          <h1 className="font-heading mt-0.5 text-2xl font-bold tracking-tight text-[#182320] sm:text-3xl">
            Front Desk Workspace
          </h1>
        </div>
        <p className="text-xs text-[#4F5D57] sm:text-right">
          Business Date (IST):{' '}
          <span className="font-semibold text-[#182320]">
            {formatIstDate()}
          </span>
          {lastUpdatedAt ? (
            <span className="ml-2 tabular-nums">
              · Synced {formatIstTime(lastUpdatedAt)}
            </span>
          ) : null}
        </p>
      </div>

      {staleWarning ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E7C6B3] bg-[#FBF2EC] px-4 py-2.5 text-xs font-medium text-[#8F4A2B]"
          role="status"
        >
          <span>{staleWarning}</span>
          <button
            type="button"
            onClick={() => void refreshNow()}
            className="underline hover:text-[#6E361E]"
          >
            Retry now
          </button>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E7C6B3] bg-[#FBF2EC] p-4 text-sm text-[#8F4A2B]"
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

      <ClinicPulseSection
        visits={visits}
        doctors={doctors}
        loading={loading}
      />
    </div>
  );
}
