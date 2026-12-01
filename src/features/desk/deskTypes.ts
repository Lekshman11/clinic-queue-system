import type { VisitStatus } from '../../types/queue';

export interface DeskDoctorOption {
  id: string;
  display_label: string;
  active: boolean;
}

export interface DeskVisitRecord {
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

export interface RegisterVisitInput {
  patientName: string;
  age: number;
  mobile: string;
  doctorId: string;
  requestId: string;
}

export interface RegisterVisitResult {
  visit_id: string;
  token_no: number;
  registered_at: string;
  doctor_id: string;
  status: VisitStatus;
}

export interface DeskStats {
  total: number;
  waiting: number;
  serving: number;
  completed: number;
}

export interface DeskFilters {
  search: string;
  doctorId: string;
  status: 'all' | VisitStatus;
}

