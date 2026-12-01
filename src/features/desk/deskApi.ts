import { getSupabaseClient } from '../../lib/supabase';
import type {
  DeskDoctorOption,
  DeskVisitRecord,
  RegisterVisitInput,
  RegisterVisitResult,
} from './deskTypes';

const PAGE_SIZE = 500;

export async function fetchActiveDoctors(): Promise<DeskDoctorOption[]> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from('doctors')
    .select('id, display_label, active')
    .eq('active', true)
    .order('display_label', { ascending: true });

  if (error) {
    throw new Error('Unable to load active doctors.');
  }

  return (data ?? []) as DeskDoctorOption[];
}

export async function fetchTodayVisitsPaginated(): Promise<DeskVisitRecord[]> {
  const client = getSupabaseClient();
  const allRows: DeskVisitRecord[] = [];
  let from = 0;

  while (true) {
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await client
      .from('visits')
      .select(
        'id, service_date, token_no, doctor_id, patient_name, age, mobile, status, registered_at, called_at, completed_at',
      )
      .order('registered_at', { ascending: false })
      .order('token_no', { ascending: false })
      .range(from, to);

    if (error) {
      throw new Error('Unable to load today’s patient queue.');
    }

    const batch = (data ?? []) as DeskVisitRecord[];
    allRows.push(...batch);

    if (batch.length < PAGE_SIZE) {
      break;
    }
    from += PAGE_SIZE;
  }

  return allRows;
}

export class RegisterVisitError extends Error {
  readonly code?: string;
  readonly isUncertainOutcome: boolean;
  readonly isConflict: boolean;
  readonly isUnauthorized: boolean;

  constructor(
    message: string,
    options?: {
      code?: string;
      isUncertainOutcome?: boolean;
      isConflict?: boolean;
      isUnauthorized?: boolean;
    },
  ) {
    super(message);
    this.name = 'RegisterVisitError';
    this.code = options?.code;
    this.isUncertainOutcome = Boolean(options?.isUncertainOutcome);
    this.isConflict = Boolean(options?.isConflict);
    this.isUnauthorized = Boolean(options?.isUnauthorized);
  }
}

export async function registerVisitRpc(
  input: RegisterVisitInput,
): Promise<RegisterVisitResult> {
  const client = getSupabaseClient();

  try {
    const { data, error } = await client.rpc('register_visit', {
      p_patient_name: input.patientName,
      p_age: input.age,
      p_mobile: input.mobile,
      p_doctor_id: input.doctorId,
      p_request_id: input.requestId,
    });

    if (error) {
      if (error.code === '42501') {
        throw new RegisterVisitError(
          'Your front-desk session is unauthorized or has expired. Please sign in again.',
          { code: error.code, isUnauthorized: true },
        );
      }

      if (error.code === '23505') {
        throw new RegisterVisitError(
          'This submission ID conflicts with an existing registration (or a previous business day). Start a new registration to issue a fresh token.',
          { code: error.code, isConflict: true },
        );
      }

      if (error.code === '22023') {
        throw new RegisterVisitError(
          'Please check the patient details and selected doctor and try again.',
          { code: error.code },
        );
      }

      throw new RegisterVisitError(
        'Could not confirm whether registration completed. Retry using the same submission ID.',
        { code: error.code, isUncertainOutcome: true },
      );
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row || typeof row.token_no !== 'number') {
      throw new RegisterVisitError(
        'Unexpected server response. Retry using the same submission ID.',
        { isUncertainOutcome: true },
      );
    }

    return row as RegisterVisitResult;
  } catch (err) {
    if (err instanceof RegisterVisitError) {
      throw err;
    }

    throw new RegisterVisitError(
      'Network error while registering patient. Retry using the same submission ID to avoid duplicate tokens.',
      { isUncertainOutcome: true },
    );
  }
}

