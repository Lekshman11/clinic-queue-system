import { formatTokenNumber } from '../../lib/time';
import type {
  DeskFilters,
  DeskStats,
  DeskVisitRecord,
} from './deskTypes';

export interface RegistrationFormRawValues {
  patientName: string;
  age: string;
  mobile: string;
  doctorId: string;
}

export interface RegistrationFieldErrors {
  patientName?: string;
  age?: string;
  mobile?: string;
  doctorId?: string;
}

export interface NormalizedRegistrationPayload {
  patientName: string;
  age: number;
  mobile: string;
  doctorId: string;
}

export type RegistrationValidationResult =
  | { valid: true; normalized: NormalizedRegistrationPayload }
  | { valid: false; errors: RegistrationFieldErrors };

export function normalizePatientName(raw: string): string {
  return raw.replace(/^[\s\uFEFF\xA0]+|[\s\uFEFF\xA0]+$/g, '');
}

export function validateRegistrationForm(
  values: RegistrationFormRawValues,
  validDoctorIds: ReadonlySet<string>,
): RegistrationValidationResult {
  const errors: RegistrationFieldErrors = {};

  const trimmedName = normalizePatientName(values.patientName);
  if (trimmedName.length < 1 || trimmedName.length > 80) {
    errors.patientName = 'Enter a patient name between 1 and 80 characters.';
  }

  const trimmedAge = values.age.trim();
  const parsedAge = Number(trimmedAge);
  if (
    trimmedAge.length === 0 ||
    !Number.isInteger(parsedAge) ||
    parsedAge < 0 ||
    parsedAge > 120
  ) {
    errors.age = 'Enter a whole-number age between 0 and 120.';
  }

  const trimmedMobile = values.mobile.trim();
  if (!/^[0-9]{10}$/.test(trimmedMobile)) {
    errors.mobile = 'Enter a 10-digit numeric mobile number.';
  }

  if (!values.doctorId || !validDoctorIds.has(values.doctorId)) {
    errors.doctorId = 'Select an active doctor.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    normalized: {
      patientName: trimmedName,
      age: parsedAge,
      mobile: trimmedMobile,
      doctorId: values.doctorId,
    },
  };
}

export function computeDeskStats(visits: readonly DeskVisitRecord[]): DeskStats {
  let waiting = 0;
  let serving = 0;
  let completed = 0;

  for (const visit of visits) {
    if (visit.status === 'waiting') waiting += 1;
    else if (visit.status === 'serving') serving += 1;
    else if (visit.status === 'completed') completed += 1;
  }

  return {
    total: visits.length,
    waiting,
    serving,
    completed,
  };
}

export function filterDeskVisits(
  visits: readonly DeskVisitRecord[],
  filters: DeskFilters,
): DeskVisitRecord[] {
  const query = filters.search.trim().toLowerCase();

  return visits.filter((visit) => {
    if (filters.doctorId !== 'all' && visit.doctor_id !== filters.doctorId) {
      return false;
    }

    if (filters.status !== 'all' && visit.status !== filters.status) {
      return false;
    }

    if (query.length > 0) {
      const nameMatch = visit.patient_name.toLowerCase().includes(query);
      const tokenRawMatch = String(visit.token_no).includes(query);
      const tokenPaddedMatch = formatTokenNumber(visit.token_no).includes(query);
      if (!nameMatch && !tokenRawMatch && !tokenPaddedMatch) {
        return false;
      }
    }

    return true;
  });
}

