export type UserRole = 'desk' | 'doctor';

export type VisitStatus = 'waiting' | 'serving' | 'done';

export interface SupabaseConfigStatus {
  configured: boolean;
  missingVars: string[];
}

