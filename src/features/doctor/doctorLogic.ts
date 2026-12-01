import type { DoctorStatsData, DoctorVisitRecord } from './doctorTypes';

export interface PartitionedDoctorQueue {
  currentServing: DoctorVisitRecord | null;
  waitingQueue: DoctorVisitRecord[];
  completedHistory: DoctorVisitRecord[];
  stats: DoctorStatsData;
}

export function partitionDoctorVisits(
  visits: readonly DoctorVisitRecord[],
): PartitionedDoctorQueue {
  let currentServing: DoctorVisitRecord | null = null;
  const waitingQueue: DoctorVisitRecord[] = [];
  const completedHistory: DoctorVisitRecord[] = [];

  for (const visit of visits) {
    if (visit.status === 'serving') {
      if (!currentServing) {
        currentServing = visit;
      }
    } else if (visit.status === 'waiting') {
      waitingQueue.push(visit);
    } else if (visit.status === 'completed') {
      completedHistory.push(visit);
    }
  }

  // Deterministic FIFO order for waiting patients
  waitingQueue.sort((a, b) => a.token_no - b.token_no);

  // Most recently completed first for today's history
  completedHistory.sort((a, b) => {
    const tA = a.completed_at ? Date.parse(a.completed_at) : 0;
    const tB = b.completed_at ? Date.parse(b.completed_at) : 0;
    if (tB !== tA) return tB - tA;
    return b.token_no - a.token_no;
  });

  return {
    currentServing,
    waitingQueue,
    completedHistory,
    stats: {
      waiting: waitingQueue.length,
      serving: currentServing ? 1 : 0,
      completed: completedHistory.length,
    },
  };
}

export interface DoctorActionAvailability {
  canCallNext: boolean;
  canComplete: boolean;
}

export function getDoctorActionAvailability(params: {
  currentServing: DoctorVisitRecord | null;
  waitingCount: number;
  actionPending: boolean;
  isAuthorized: boolean;
}): DoctorActionAvailability {
  const { currentServing, waitingCount, actionPending, isAuthorized } = params;

  return {
    canCallNext:
      isAuthorized &&
      !actionPending &&
      currentServing === null &&
      waitingCount > 0,
    canComplete: isAuthorized && !actionPending && currentServing !== null,
  };
}

