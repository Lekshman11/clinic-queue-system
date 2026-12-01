import { getSupabaseClient } from '../../lib/supabase';
import type {
  CallNextResponse,
  CompleteVisitResponse,
  DoctorVisitRecord,
} from './doctorTypes';

const PAGE_SIZE = 500;

export class DoctorRpcError extends Error {
  readonly code?: string;
  readonly isUncertainOutcome: boolean;
  readonly isUnauthorized: boolean;
  readonly isStaleOrInvalid: boolean;

  constructor(
    message: string,
    options?: {
      code?: string;
      isUncertainOutcome?: boolean;
      isUnauthorized?: boolean;
      isStaleOrInvalid?: boolean;
    },
  ) {
    super(message);
    this.name = 'DoctorRpcError';
    this.code = options?.code;
    this.isUncertainOutcome = Boolean(options?.isUncertainOutcome);
    this.isUnauthorized = Boolean(options?.isUnauthorized);
    this.isStaleOrInvalid = Boolean(options?.isStaleOrInvalid);
  }
}

export async function fetchDoctorVisitsPaginated(): Promise<
  DoctorVisitRecord[]
> {
  const client = getSupabaseClient();
  const allRows: DoctorVisitRecord[] = [];
  let from = 0;

  while (true) {
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await client
      .from('visits')
      .select(
        'id, service_date, token_no, doctor_id, patient_name, age, mobile, status, registered_at, called_at, completed_at',
      )
      .order('token_no', { ascending: true })
      .range(from, to);

    if (error) {
      throw new Error('Unable to load your assigned patient queue.');
    }

    const batch = (data ?? []) as DoctorVisitRecord[];
    allRows.push(...batch);

    if (batch.length < PAGE_SIZE) {
      break;
    }
    from += PAGE_SIZE;
  }

  return allRows;
}

export async function callNextRpc(): Promise<CallNextResponse> {
  const client = getSupabaseClient();

  try {
    const { data, error } = await client.rpc('call_next');

    if (error) {
      if (error.code === '42501') {
        throw new DoctorRpcError(
          'Your doctor session is unauthorized or inactive. Please sign in again.',
          { code: error.code, isUnauthorized: true },
        );
      }

      throw new DoctorRpcError(
        'Could not confirm Call Next outcome. Reconciling queue state...',
        { code: error.code, isUncertainOutcome: true },
      );
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (
      !row ||
      (row.outcome !== 'called' &&
        row.outcome !== 'empty' &&
        row.outcome !== 'already_serving')
    ) {
      throw new DoctorRpcError(
        'Unexpected Call Next response. Reconciling queue state...',
        { isUncertainOutcome: true },
      );
    }

    return row as CallNextResponse;
  } catch (err) {
    if (err instanceof DoctorRpcError) {
      throw err;
    }

    throw new DoctorRpcError(
      'Network error during Call Next. Reconciling authoritative queue state...',
      { isUncertainOutcome: true },
    );
  }
}

export async function completeVisitRpc(
  visitId: string,
): Promise<CompleteVisitResponse> {
  const client = getSupabaseClient();

  try {
    const { data, error } = await client.rpc('complete_visit', {
      p_visit_id: visitId,
    });

    if (error) {
      if (error.code === '42501') {
        throw new DoctorRpcError(
          'Your doctor session is unauthorized or inactive. Please sign in again.',
          { code: error.code, isUnauthorized: true },
        );
      }

      if (error.code === 'P0001' || error.code === 'P0002') {
        throw new DoctorRpcError(
          'This visit is no longer the active serving visit for your queue today.',
          { code: error.code, isStaleOrInvalid: true },
        );
      }

      throw new DoctorRpcError(
        'Could not confirm Done outcome. Reconciling visit state...',
        { code: error.code, isUncertainOutcome: true },
      );
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (
      !row ||
      (row.outcome !== 'completed' && row.outcome !== 'already_completed')
    ) {
      throw new DoctorRpcError(
        'Unexpected completion response. Reconciling visit state...',
        { isUncertainOutcome: true },
      );
    }

    return row as CompleteVisitResponse;
  } catch (err) {
    if (err instanceof DoctorRpcError) {
      throw err;
    }

    throw new DoctorRpcError(
      'Network error while completing visit. Reconciling exact visit state...',
      { isUncertainOutcome: true },
    );
  }
}

