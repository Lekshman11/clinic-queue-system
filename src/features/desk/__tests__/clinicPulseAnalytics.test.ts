import { describe, expect, it } from 'vitest';
import {
  computeAverageWaitTime,
  computeCompletionRate,
  computeDoctorWorkload,
  computeHourlyArrivalsIst,
  computeLongestCurrentWait,
  formatWaitDuration,
} from '../clinicPulseAnalytics';
import type { DeskDoctorOption, DeskVisitRecord } from '../deskTypes';

function makeVisit(overrides: Partial<DeskVisitRecord>): DeskVisitRecord {
  return {
    id: 'v-1',
    service_date: '2026-12-02',
    token_no: 1,
    doctor_id: 'doc-1',
    patient_name: 'Synthetic Patient',
    age: 30,
    mobile: '9000000001',
    status: 'waiting',
    registered_at: '2026-12-02T03:30:00Z', // 09:00 AM IST
    called_at: null,
    completed_at: null,
    ...overrides,
  };
}

describe('clinicPulseAnalytics', () => {
  it('computes average wait time excluding waiting, missing, and negative durations', () => {
    const visits: DeskVisitRecord[] = [
      makeVisit({
        id: '1',
        status: 'completed',
        registered_at: '2026-12-02T03:30:00Z',
        called_at: '2026-12-02T03:35:00Z', // 300s
      }),
      makeVisit({
        id: '2',
        status: 'serving',
        registered_at: '2026-12-02T03:30:00Z',
        called_at: '2026-12-02T03:31:00Z', // 60s
      }),
      makeVisit({
        id: '3',
        status: 'waiting',
        registered_at: '2026-12-02T03:30:00Z',
        called_at: null,
      }),
      makeVisit({
        id: '4',
        status: 'completed',
        registered_at: '2026-12-02T03:40:00Z',
        called_at: '2026-12-02T03:39:00Z', // negative -> excluded
      }),
      makeVisit({
        id: '5',
        status: 'completed',
        registered_at: '2026-12-02T03:40:00Z',
        called_at: 'invalid-date', // invalid -> excluded
      }),
    ];

    const res = computeAverageWaitTime(visits);
    expect(res).toEqual({ averageSeconds: 180, sampleSize: 2 });
    expect(formatWaitDuration(180)).toBe('3m 00s');
    expect(computeAverageWaitTime([])).toBeNull();
  });

  it('computes completion rate and handles empty dataset', () => {
    expect(computeCompletionRate([])).toEqual({
      completed: 0,
      total: 0,
      percentage: 0,
    });

    const visits = [
      makeVisit({ id: '1', status: 'completed' }),
      makeVisit({ id: '2', status: 'serving' }),
      makeVisit({ id: '3', status: 'waiting' }),
      makeVisit({ id: '4', status: 'completed' }),
    ];
    expect(computeCompletionRate(visits)).toEqual({
      completed: 2,
      total: 4,
      percentage: 50,
    });
  });

  it('groups arrivals into chronological IST hourly buckets with zero-count hours', () => {
    expect(computeHourlyArrivalsIst([])).toEqual([]);

    const visits = [
      makeVisit({ id: '1', registered_at: '2026-12-02T03:45:00Z' }), // 9:15 AM IST -> 9
      makeVisit({ id: '2', registered_at: '2026-12-02T04:10:00Z' }), // 9:40 AM IST -> 9
      makeVisit({ id: '3', registered_at: '2026-12-02T07:05:00Z' }), // 12:35 PM IST -> 12
    ];

    expect(computeHourlyArrivalsIst(visits)).toEqual([
      { hour24: 9, label: '9 AM', count: 2 },
      { hour24: 10, label: '10 AM', count: 0 },
      { hour24: 11, label: '11 AM', count: 0 },
      { hour24: 12, label: '12 PM', count: 1 },
    ]);
  });

  it('computes doctor workload including zero-patient doctors', () => {
    const doctors: DeskDoctorOption[] = [
      { id: 'doc-1', display_label: 'Doctor 1', active: true },
      { id: 'doc-2', display_label: 'Doctor 2', active: true },
    ];
    const visits = [
      makeVisit({ id: '1', doctor_id: 'doc-1', status: 'waiting' }),
      makeVisit({ id: '2', doctor_id: 'doc-1', status: 'completed' }),
    ];

    expect(computeDoctorWorkload(visits, doctors)).toEqual([
      {
        doctorId: 'doc-1',
        doctorLabel: 'Doctor 1',
        waiting: 1,
        serving: 0,
        completed: 1,
        total: 2,
      },
      {
        doctorId: 'doc-2',
        doctorLabel: 'Doctor 2',
        waiting: 0,
        serving: 0,
        completed: 0,
        total: 0,
      },
    ]);
  });

  it('computes longest current elapsed wait among waiting visits', () => {
    const nowMs = Date.parse('2026-12-02T04:00:00Z');
    const visits = [
      makeVisit({
        id: '1',
        token_no: 2,
        status: 'waiting',
        registered_at: '2026-12-02T03:50:00Z', // 600s
      }),
      makeVisit({
        id: '2',
        token_no: 1,
        status: 'completed',
        registered_at: '2026-12-02T03:30:00Z',
      }),
    ];

    expect(computeLongestCurrentWait(visits, nowMs)).toEqual({
      elapsedSeconds: 600,
      tokenNo: 2,
    });

    // Regression: newly registered waiting patient with 0s elapsed or slight server clock skew must not be treated as empty
    const justRegistered = [
      makeVisit({
        id: '3',
        token_no: 3,
        status: 'waiting',
        registered_at: '2026-12-02T04:00:05Z', // 5s ahead of local nowMs
      }),
    ];
    expect(computeLongestCurrentWait(justRegistered, nowMs)).toEqual({
      elapsedSeconds: 0,
      tokenNo: 3,
    });
  });
});

