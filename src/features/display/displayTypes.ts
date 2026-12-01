export interface PublicDoctorQueue {
  doctor_label: string;
  current_token: number | null;
  next_tokens: number[];
}

export type PublicConnectionStatus =
  | 'loading'
  | 'live'
  | 'reconnecting'
  | 'error';

