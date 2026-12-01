import type { VisitStatus } from '../../types/queue';

export interface DoctorVisitRecord {
  id: string;
  service_date: string;
  token_no: number;
  doctor_id: string;
  patient_name: string;
  age: number;
  mobile: string;
  status: VisitStatus;
  registered_at: string;
  called_at: string | null;
  completed_at: string | null;
}

export type CallNextOutcome = 'called' | 'empty' | 'already_serving';

export interface CallNextResponse {
  outcome: CallNextOutcome;
  visit_id: string | null;
  token_no: number | null;
  patient_name: string | null;
  age: number | null;
  mobile: string | null;
  registered_at: string | null;
  called_at: string | null;
}

export type CompleteVisitOutcome = 'completed' | 'already_completed';

export interface CompleteVisitResponse {
  outcome: CompleteVisitOutcome;
  visit_id: string;
  token_no: number;
  completed_at: string;
}

export interface DoctorStatsData {
  waiting: number;
  serving: number;
  completed: number;
}

