import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchPublicQueue } from './displayApi';
import type { PublicConnectionStatus, PublicDoctorQueue } from './displayTypes';

const PUBLIC_POLL_MS = 2_000;

export interface UsePublicQueueResult {
  panels: PublicDoctorQueue[];
  connectionStatus: PublicConnectionStatus;
  lastUpdatedAt: string | null;
  refreshNow: () => void;
}

export function usePublicQueue(
  pollIntervalMs: number = PUBLIC_POLL_MS,
): UsePublicQueueResult {
  const [panels, setPanels] = useState<PublicDoctorQueue[]>([]);
  const [connectionStatus, setConnectionStatus] =
    useState<PublicConnectionStatus>('loading');
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);

  const inFlightRef = useRef<boolean>(false);
  const requestSeqRef = useRef<number>(0);
  const hasSnapshotRef = useRef<boolean>(false);
  const timerRef = useRef<number | null>(null);
  const mountedRef = useRef<boolean>(true);

  const clearScheduledTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const pollOnce = useCallback(async () => {
    if (inFlightRef.current) return;

    inFlightRef.current = true;
    const currentSeq = ++requestSeqRef.current;

    try {
      const nextPanels = await fetchPublicQueue();
      if (!mountedRef.current || requestSeqRef.current !== currentSeq) return;

      hasSnapshotRef.current = true;
      setPanels(nextPanels);
      setConnectionStatus('live');
      setLastUpdatedAt(new Date().toISOString());
    } catch {
      if (!mountedRef.current || requestSeqRef.current !== currentSeq) return;

      setConnectionStatus(hasSnapshotRef.current ? 'reconnecting' : 'error');
    } finally {
      inFlightRef.current = false;
      if (mountedRef.current && document.visibilityState === 'visible') {
        clearScheduledTimer();
        timerRef.current = window.setTimeout(() => {
          void pollOnce();
        }, pollIntervalMs);
      }
    }
  }, [clearScheduledTimer, pollIntervalMs]);

  const refreshNow = useCallback(() => {
    clearScheduledTimer();
    void pollOnce();
  }, [clearScheduledTimer, pollOnce]);

  useEffect(() => {
    mountedRef.current = true;
    void pollOnce();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        clearScheduledTimer();
        void pollOnce();
      } else {
        clearScheduledTimer();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      mountedRef.current = false;
      clearScheduledTimer();
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [clearScheduledTimer, pollOnce]);

  return {
    panels,
    connectionStatus,
    lastUpdatedAt,
    refreshNow,
  };
}

