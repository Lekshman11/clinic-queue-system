import { Link } from 'react-router-dom';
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Doctor Queue Workspace
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Assigned Queue:{' '}
            <span className="font-semibold text-teal-800">
              {doctor?.display_label ?? 'Assigned Doctor'}
            </span>{' '}
            · Business Date (IST):{' '}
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

        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="secondary"
            onClick={() => void refreshNow()}
            disabled={loading || refreshing}
          >
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Link
            to="/display"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 shadow-xs transition-colors hover:bg-slate-50"
          >
            Public Display &rarr;
          </Link>
        </div>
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

      {actionNotice ? (
        <div
          className={`rounded-lg border px-4 py-3 text-sm font-medium ${
            actionNotice.tone === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-teal-200 bg-teal-50 text-teal-900'
          }`}
          role={actionNotice.tone === 'error' ? 'alert' : 'status'}
        >
          {actionNotice.text}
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

