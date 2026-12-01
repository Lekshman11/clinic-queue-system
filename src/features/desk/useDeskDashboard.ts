import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { fetchActiveDoctors, fetchTodayVisitsPaginated } from './deskApi';
import type { DeskDoctorOption, DeskVisitRecord } from './deskTypes';

const POLL_INTERVAL_MS = 5_000;

export interface UseDeskDashboardResult {
  doctors: DeskDoctorOption[];
  visits: DeskVisitRecord[];
  loading: boolean;
  refreshing: boolean;
  errorMessage: string | null;
  staleWarning: string | null;
  lastUpdatedAt: string | null;
  refreshNow: () => Promise<void>;
}

interface DeskDataState {
  doctors: DeskDoctorOption[];
  visits: DeskVisitRecord[];
  loading: boolean;
  refreshing: boolean;
  errorMessage: string | null;
  staleWarning: string | null;
  lastUpdatedAt: string | null;
}

const INITIAL_STATE: DeskDataState = {
  doctors: [],
  visits: [],
  loading: true,
  refreshing: false,
  errorMessage: null,
  staleWarning: null,
  lastUpdatedAt: null,
};

export function useDeskDashboard(): UseDeskDashboardResult {
  const { status, profile } = useAuth();
  const isAuthorizedDesk = status === 'authenticated' && profile?.role === 'desk';

  const [state, setState] = useState<DeskDataState>(INITIAL_STATE);

  const inFlightRef = useRef<boolean>(false);
  const requestSeqRef = useRef<number>(0);
  const hasLoadedRef = useRef<boolean>(false);
  const mountedRef = useRef<boolean>(true);

  const loadData = useCallback(
    async (isManualOrInitial: boolean) => {
      if (!isAuthorizedDesk || inFlightRef.current) return;

      inFlightRef.current = true;
      const currentSeq = ++requestSeqRef.current;

      setState((prev) => ({
        ...prev,
        loading: isManualOrInitial && !hasLoadedRef.current ? true : prev.loading,
        refreshing: isManualOrInitial && hasLoadedRef.current ? true : prev.refreshing,
      }));

      try {
        const [doctorRows, visitRows] = await Promise.all([
          fetchActiveDoctors(),
          fetchTodayVisitsPaginated(),
        ]);

        if (!mountedRef.current || requestSeqRef.current !== currentSeq) {
          return;
        }

        hasLoadedRef.current = true;
        setState({
          doctors: doctorRows,
          visits: visitRows,
          loading: false,
          refreshing: false,
          errorMessage: null,
          staleWarning: null,
          lastUpdatedAt: new Date().toISOString(),
        });
      } catch {
        if (!mountedRef.current || requestSeqRef.current !== currentSeq) {
          return;
        }

        setState((prev) => ({
          ...prev,
          loading: false,
          refreshing: false,
          staleWarning: hasLoadedRef.current
            ? 'Unable to refresh live queue. Showing last confirmed data.'
            : null,
          errorMessage: hasLoadedRef.current
            ? null
            : 'Unable to load front-desk queue data. Please retry.',
        }));
      } finally {
        inFlightRef.current = false;
      }
    },
    [isAuthorizedDesk],
  );

  const refreshNow = useCallback(async () => {
    await loadData(true);
  }, [loadData]);

  useEffect(() => {
    mountedRef.current = true;

    if (!isAuthorizedDesk) {
      requestSeqRef.current += 1;
      hasLoadedRef.current = false;
      Promise.resolve().then(() => {
        if (mountedRef.current) {
          setState({ ...INITIAL_STATE, loading: false });
        }
      });
      return;
    }

    void loadData(true);

    const timerId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadData(false);
      }
    }, POLL_INTERVAL_MS);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void loadData(false);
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
  }, [isAuthorizedDesk, loadData]);

  if (!isAuthorizedDesk) {
    return {
      ...INITIAL_STATE,
      loading: false,
      refreshNow,
    };
  }

  return {
    ...state,
    refreshNow,
  };
}
