import { describe, expect, it } from 'vitest';
import { DoctorRpcError } from '../doctorApi';
import {
  getDoctorActionAvailability,
  partitionDoctorVisits,
} from '../doctorLogic';
import type { DoctorVisitRecord } from '../doctorTypes';

function makeVisit(
  overrides: Partial<DoctorVisitRecord>,
): DoctorVisitRecord {
  return {
    id: 'v-1',
    service_date: '2026-12-01',
    token_no: 1,
    doctor_id: 'doc-1',
    patient_name: 'Synthetic Patient',
    age: 30,
    mobile: '9000000001',
    status: 'waiting',
    registered_at: '2026-12-01T10:00:00Z',
    called_at: null,
    completed_at: null,
    ...overrides,
  };
}

describe('doctorLogic', () => {
  it('partitions visits into serving, FIFO waiting queue, completed history, and stats', () => {
    const visits: DoctorVisitRecord[] = [
      makeVisit({ id: 'v-3', token_no: 15, status: 'waiting' }),
      makeVisit({ id: 'v-1', token_no: 5, status: 'waiting' }),
      makeVisit({
        id: 'v-2',
        token_no: 2,
        status: 'serving',
        called_at: '2026-12-01T10:05:00Z',
      }),
      makeVisit({
        id: 'v-0',
        token_no: 1,
        status: 'completed',
        called_at: '2026-12-01T10:01:00Z',
        completed_at: '2026-12-01T10:04:00Z',
      }),
    ];

    const res = partitionDoctorVisits(visits);
    expect(res.currentServing?.id).toBe('v-2');
    expect(res.waitingQueue.map((v) => v.token_no)).toEqual([5, 15]);
    expect(res.completedHistory.map((v) => v.id)).toEqual(['v-0']);
    expect(res.stats).toEqual({ waiting: 2, serving: 1, completed: 1 });
  });

  it('handles empty queue state cleanly', () => {
    const res = partitionDoctorVisits([]);
    expect(res.currentServing).toBeNull();
    expect(res.waitingQueue).toEqual([]);
    expect(res.completedHistory).toEqual([]);
    expect(res.stats).toEqual({ waiting: 0, serving: 0, completed: 0 });
  });

  it('computes action availability by queue state', () => {
    expect(
      getDoctorActionAvailability({
        currentServing: null,
        waitingCount: 0,
        actionPending: false,
        isAuthorized: true,
      }),
    ).toEqual({ canCallNext: false, canComplete: false });

    expect(
      getDoctorActionAvailability({
        currentServing: null,
        waitingCount: 2,
        actionPending: false,
        isAuthorized: true,
      }),
    ).toEqual({ canCallNext: true, canComplete: false });

    expect(
      getDoctorActionAvailability({
        currentServing: makeVisit({ status: 'serving' }),
        waitingCount: 2,
        actionPending: false,
        isAuthorized: true,
      }),
    ).toEqual({ canCallNext: false, canComplete: true });

    expect(
      getDoctorActionAvailability({
        currentServing: null,
        waitingCount: 2,
        actionPending: true,
        isAuthorized: true,
      }),
    ).toEqual({ canCallNext: false, canComplete: false });
  });

  it('classifies uncertain and stale DoctorRpcError outcomes', () => {
    const uncertain = new DoctorRpcError('Network error', {
      isUncertainOutcome: true,
    });
    expect(uncertain.isUncertainOutcome).toBe(true);
    expect(uncertain.isStaleOrInvalid).toBe(false);

    const stale = new DoctorRpcError('Stale visit', {
      code: 'P0002',
      isStaleOrInvalid: true,
    });
    expect(stale.isStaleOrInvalid).toBe(true);
    expect(stale.code).toBe('P0002');
  });
});

