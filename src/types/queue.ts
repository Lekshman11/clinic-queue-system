export type UserRole = 'desk' | 'doctor';

export type VisitStatus = 'waiting' | 'serving' | 'completed';

export interface SupabaseConfigStatus {
  configured: boolean;
  missingVars: string[];
}

