import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatTokenNumber } from '../../lib/time';
import { useAuth } from '../auth/AuthContext';
import {
  callNextRpc,
  completeVisitRpc,
  DoctorRpcError,
  fetchDoctorVisitsPaginated,
} from './doctorApi';
import {
  getDoctorActionAvailability,
  partitionDoctorVisits,
} from './doctorLogic';
import type { DoctorVisitRecord } from './doctorTypes';

const POLL_INTERVAL_MS = 4_000;

interface DoctorState {
  visits: DoctorVisitRecord[];
  loading: boolean;
  refreshing: boolean;
  actionPending: boolean;
  errorMessage: string | null;
  staleWarning: string | null;
  actionNotice: { tone: 'info' | 'error'; text: string } | null;
  lastUpdatedAt: string | null;
}

const INITIAL_STATE: DoctorState = {
  visits: [],
  loading: true,
  refreshing: false,
  actionPending: false,
  errorMessage: null,
  staleWarning: null,
  actionNotice: null,
  lastUpdatedAt: null,
};

export function useDoctorDashboard() {
  const { status, profile, doctor } = useAuth();
  const isAuthorizedDoctor =
    status === 'authenticated' &&
    profile?.role === 'doctor' &&
    Boolean(doctor?.active);

  const [state, setState] = useState<DoctorState>(INITIAL_STATE);

  const inFlightReadRef = useRef<boolean>(false);
  const actionPendingRef = useRef<boolean>(false);
  const requestSeqRef = useRef<number>(0);
  const hasLoadedRef = useRef<boolean>(false);
  const mountedRef = useRef<boolean>(true);

  const loadVisits = useCallback(
    async (isManualOrInitial: boolean) => {
      if (!isAuthorizedDoctor || inFlightReadRef.current) return;

      inFlightReadRef.current = true;
      const currentSeq = ++requestSeqRef.current;

      setState((prev) => ({
        ...prev,
        loading: isManualOrInitial && !hasLoadedRef.current ? true : prev.loading,
        refreshing: isManualOrInitial && hasLoadedRef.current ? true : prev.refreshing,
      }));

      try {
        const rows = await fetchDoctorVisitsPaginated();
        if (!mountedRef.current || requestSeqRef.current !== currentSeq) return;

        hasLoadedRef.current = true;
        setState((prev) => ({
          ...prev,
          visits: rows,
          loading: false,
          refreshing: false,
          errorMessage: null,
          staleWarning: null,
          lastUpdatedAt: new Date().toISOString(),
        }));
      } catch {
        if (!mountedRef.current || requestSeqRef.current !== currentSeq) return;

        setState((prev) => ({
          ...prev,
          loading: false,
          refreshing: false,
          staleWarning: hasLoadedRef.current
            ? 'Unable to refresh queue. Showing last confirmed data.'
            : null,
          errorMessage: hasLoadedRef.current
            ? null
            : 'Unable to load your doctor queue. Please retry.',
        }));
      } finally {
        inFlightReadRef.current = false;
      }
    },
    [isAuthorizedDoctor],
  );

  const refreshNow = useCallback(async () => {
    await loadVisits(true);
  }, [loadVisits]);

  useEffect(() => {
    mountedRef.current = true;

    if (!isAuthorizedDoctor) {
      requestSeqRef.current += 1;
      hasLoadedRef.current = false;
      Promise.resolve().then(() => {
        if (mountedRef.current) {
          setState({ ...INITIAL_STATE, loading: false });
        }
      });
      return;
    }

    void loadVisits(true);

    const timerId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadVisits(false);
      }
    }, POLL_INTERVAL_MS);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void loadVisits(false);
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      mountedRef.current = false;
      window.clearInterval(timerId);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [isAuthorizedDoctor, loadVisits]);

  const partitioned = useMemo(
    () => partitionDoctorVisits(isAuthorizedDoctor ? state.visits : []),
    [isAuthorizedDoctor, state.visits],
  );

  const actions = useMemo(
    () =>
      getDoctorActionAvailability({
        currentServing: partitioned.currentServing,
        waitingCount: partitioned.waitingQueue.length,
        actionPending: state.actionPending,
        isAuthorized: isAuthorizedDoctor,
      }),
    [
      partitioned.currentServing,
      partitioned.waitingQueue.length,
      state.actionPending,
      isAuthorizedDoctor,
    ],
  );

  const callNext = useCallback(async () => {
    if (!isAuthorizedDoctor || actionPendingRef.current) return;

    actionPendingRef.current = true;
    setState((prev) => ({ ...prev, actionPending: true, actionNotice: null }));

    try {
      const res = await callNextRpc();
      await loadVisits(true);
      if (!mountedRef.current) return;

      if (res.outcome === 'called' && res.token_no !== null) {
        setState((prev) => ({
          ...prev,
          actionNotice: {
            tone: 'info',
            text: `Now serving token ${formatTokenNumber(res.token_no!)}.`,
          },
        }));
      } else if (res.outcome === 'already_serving' && res.token_no !== null) {
        setState((prev) => ({
          ...prev,
          actionNotice: {
            tone: 'info',
            text: `Token ${formatTokenNumber(res.token_no!)} is already serving. Queue reconciled.`,
          },
        }));
      } else {
        setState((prev) => ({
          ...prev,
          actionNotice: {
            tone: 'info',
            text: 'No waiting patients in your queue right now.',
          },
        }));
      }
    } catch (err) {
      if (err instanceof DoctorRpcError && err.isUncertainOutcome) {
        await loadVisits(true);
      }
      if (!mountedRef.current) return;

      setState((prev) => ({
        ...prev,
        actionNotice: {
          tone: 'error',
          text:
            err instanceof Error
              ? err.message
              : 'Unable to call next patient.',
        },
      }));
    } finally {
      actionPendingRef.current = false;
      if (mountedRef.current) {
        setState((prev) => ({ ...prev, actionPending: false }));
      }
    }
  }, [isAuthorizedDoctor, loadVisits]);

  const completeCurrentVisit = useCallback(
    async (visitId: string) => {
      if (!isAuthorizedDoctor || actionPendingRef.current) return;

      actionPendingRef.current = true;
      setState((prev) => ({
        ...prev,
        actionPending: true,
        actionNotice: null,
      }));

      try {
        const res = await completeVisitRpc(visitId);
        await loadVisits(true);
        if (!mountedRef.current) return;

        setState((prev) => ({
          ...prev,
          actionNotice: {
            tone: 'info',
            text:
              res.outcome === 'already_completed'
                ? `Token ${formatTokenNumber(res.token_no)} was already completed.`
                : `Completed token ${formatTokenNumber(res.token_no)}.`,
          },
        }));
      } catch (err) {
        if (
          err instanceof DoctorRpcError &&
          (err.isUncertainOutcome || err.isStaleOrInvalid)
        ) {
          await loadVisits(true);
        }
        if (!mountedRef.current) return;

        setState((prev) => ({
          ...prev,
          actionNotice: {
            tone: 'error',
            text:
              err instanceof Error
                ? err.message
                : 'Unable to complete this visit.',
          },
        }));
      } finally {
        actionPendingRef.current = false;
        if (mountedRef.current) {
          setState((prev) => ({ ...prev, actionPending: false }));
        }
      }
    },
    [isAuthorizedDoctor, loadVisits],
  );

  return {
    doctor,
    ...partitioned,
    ...actions,
    loading: isAuthorizedDoctor ? state.loading : false,
    refreshing: state.refreshing,
    actionPending: state.actionPending,
    errorMessage: state.errorMessage,
    staleWarning: state.staleWarning,
    actionNotice: state.actionNotice,
    lastUpdatedAt: state.lastUpdatedAt,
    refreshNow,
    callNext,
    completeCurrentVisit,
  };
}

