import { describe, expect, it } from 'vitest';
import {
  formatIstDateTime,
  formatIstTime,
  formatTokenNumber,
} from '../../../lib/time';
import type { DeskVisitRecord } from '../deskTypes';
import {
  computeDeskStats,
  filterDeskVisits,
  validateRegistrationForm,
} from '../deskValidation';

const validDoctors = new Set(['doc-1', 'doc-2']);

describe('deskValidation & time formatting', () => {
  it('accepts valid registration including age 0 and normalizes name', () => {
    const res = validateRegistrationForm(
      {
        patientName: '  Synthetic Infant  ',
        age: '0',
        mobile: '9876543210',
        doctorId: 'doc-1',
      },
      validDoctors,
    );

    expect(res.valid).toBe(true);
    if (res.valid) {
      expect(res.normalized).toEqual({
        patientName: 'Synthetic Infant',
        age: 0,
        mobile: '9876543210',
        doctorId: 'doc-1',
      });
    }
  });

  it('rejects whitespace-only names including tabs and newlines', () => {
    for (const badName of ['', '   ', '\t\n\r ']) {
      const res = validateRegistrationForm(
        {
          patientName: badName,
          age: '25',
          mobile: '9876543210',
          doctorId: 'doc-1',
        },
        validDoctors,
      );
      expect(res.valid).toBe(false);
      if (!res.valid) {
        expect(res.errors.patientName).toBeDefined();
      }
    }
  });

  it('rejects invalid mobile numbers and out-of-range ages', () => {
    const res = validateRegistrationForm(
      {
        patientName: 'Synthetic Patient',
        age: '121',
        mobile: '12345abcde',
        doctorId: 'missing-doc',
      },
      validDoctors,
    );

    expect(res.valid).toBe(false);
    if (!res.valid) {
      expect(res.errors.age).toBeDefined();
      expect(res.errors.mobile).toBeDefined();
      expect(res.errors.doctorId).toBeDefined();
    }
  });

  it('computes accurate dashboard stats from visits', () => {
    const visits: DeskVisitRecord[] = [
      {
        id: '1',
        service_date: '2026-12-01',
        token_no: 1,
        doctor_id: 'doc-1',
        patient_name: 'Synthetic One',
        age: 30,
        mobile: '9000000001',
        status: 'completed',
        registered_at: '2026-12-01T10:00:00Z',
        called_at: '2026-12-01T10:05:00Z',
        completed_at: '2026-12-01T10:15:00Z',
      },
      {
        id: '2',
        service_date: '2026-12-01',
        token_no: 2,
        doctor_id: 'doc-1',
        patient_name: 'Synthetic Two',
        age: 40,
        mobile: '9000000002',
        status: 'serving',
        registered_at: '2026-12-01T10:01:00Z',
        called_at: '2026-12-01T10:16:00Z',
        completed_at: null,
      },
      {
        id: '3',
        service_date: '2026-12-01',
        token_no: 3,
        doctor_id: 'doc-2',
        patient_name: 'Synthetic Three',
        age: 50,
        mobile: '9000000003',
        status: 'waiting',
        registered_at: '2026-12-01T10:02:00Z',
        called_at: null,
        completed_at: null,
      },
    ];

    expect(computeDeskStats(visits)).toEqual({
      total: 3,
      waiting: 1,
      serving: 1,
      completed: 1,
    });

    expect(
      filterDeskVisits(visits, {
        search: '003',
        doctorId: 'all',
        status: 'all',
      }).map((v) => v.id),
    ).toEqual(['3']);

    expect(
      filterDeskVisits(visits, {
        search: 'two',
        doctorId: 'doc-1',
        status: 'serving',
      }).map((v) => v.id),
    ).toEqual(['2']);
  });

  it('formats IST timestamps and padded tokens safely', () => {
    expect(formatIstTime(null)).toBe('—');
    expect(formatIstDateTime(null)).toBe('—');
    expect(formatIstDateTime('2026-12-01T16:30:00Z')).toContain('IST');
    expect(formatTokenNumber(1)).toBe('001');
    expect(formatTokenNumber(23)).toBe('023');
    expect(formatTokenNumber(105)).toBe('105');
  });
});

