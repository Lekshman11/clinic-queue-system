import { RefreshCw } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { formatIstDate, formatIstTime } from '../../lib/time';
import { CurrentPatientCard } from './CurrentPatientCard';
import { DoctorPatientHistory } from './DoctorPatientHistory';
import { DoctorStats } from './DoctorStats';
import { UpcomingPatientsQueue } from './UpcomingPatientsQueue';
import { useDoctorDashboard } from './useDoctorDashboard';

export function DoctorDashboardPage() {
  const {
    doctor,
    currentServing,
    waitingQueue,
    completedHistory,
    stats,
    canCallNext,
    canComplete,
    loading,
    refreshing,
    actionPending,
    errorMessage,
    staleWarning,
    actionNotice,
    lastUpdatedAt,
    refreshNow,
    callNext,
    completeCurrentVisit,
  } = useDoctorDashboard();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-[#DCD8CE] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#173D36] uppercase">
            Consultation Workspace ·{' '}
            {doctor?.display_label ?? 'Assigned Doctor'}
          </p>
          <h1 className="font-heading mt-0.5 text-2xl font-bold tracking-tight text-[#182320] sm:text-3xl">
            Doctor Queue Workspace
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs text-[#4F5D57]">
            Date (IST):{' '}
            <span className="font-semibold text-[#182320]">
              {formatIstDate()}
            </span>
            {lastUpdatedAt ? (
              <span className="ml-2 tabular-nums">
                · Synced {formatIstTime(lastUpdatedAt)}
              </span>
            ) : null}
          </p>
          <Button
            variant="secondary"
            onClick={() => void refreshNow()}
            disabled={loading || refreshing}
            className="px-3.5"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
        </div>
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

      {actionNotice ? (
        <div
          className={`rounded-lg border px-4 py-3 text-sm font-medium ${
            actionNotice.tone === 'error'
              ? 'border-[#E7C6B3] bg-[#FBF2EC] text-[#8F4A2B]'
              : 'border-[#C4D5BC] bg-[#DCE7D7]/60 text-[#173D36]'
          }`}
          role={actionNotice.tone === 'error' ? 'alert' : 'status'}
        >
          {actionNotice.text}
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

      <DoctorStats stats={stats} loading={loading} />

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-5">
          <CurrentPatientCard
            currentServing={currentServing}
            waitingCount={waitingQueue.length}
            loading={loading}
            actionPending={actionPending}
            canCallNext={canCallNext}
            canComplete={canComplete}
            onCallNext={() => void callNext()}
            onComplete={(visitId) => void completeCurrentVisit(visitId)}
          />
        </div>

        <div className="space-y-6 lg:col-span-7">
          <UpcomingPatientsQueue
            waitingQueue={waitingQueue}
            loading={loading}
          />
          <DoctorPatientHistory
            completedHistory={completedHistory}
            loading={loading}
          />
        </div>
      </div>
    </div>
  );
}
