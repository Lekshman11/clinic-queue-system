import type { User } from '@supabase/supabase-js';
import type { UserRole } from '../../types/queue';

export interface StaffProfile {
  id: string;
  role: UserRole;
  doctor_id: string | null;
}

export interface DoctorSummary {
  id: string;
  display_label: string;
  active: boolean;
}

export type AuthStatus =
  | 'loading'
  | 'unauthenticated'
  | 'authenticated'
  | 'unauthorized'
  | 'error';

export interface SignInResult {
  ok: boolean;
  error?: string;
}

export interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  profile: StaffProfile | null;
  doctor: DoctorSummary | null;
  errorMessage: string | null;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<SignInResult>;
  signOut: () => Promise<void>;
  retryProfile: () => void;
}

