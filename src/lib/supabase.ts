import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { SupabaseConfigStatus } from '../types/queue';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';

export const isSupabaseConfigured =
  supabaseUrl.length > 0 && supabasePublishableKey.length > 0;

export function getSupabaseConfigStatus(): SupabaseConfigStatus {
  const missingVars: string[] = [];
  if (!supabaseUrl) missingVars.push('VITE_SUPABASE_URL');
  if (!supabasePublishableKey) missingVars.push('VITE_SUPABASE_PUBLISHABLE_KEY');

  return {
    configured: missingVars.length === 0,
    missingVars,
  };
}

/**
 * Shared Supabase client for authenticated staff workflows.
 * Returns null until VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY are configured.
 * Never use service-role or secret keys in frontend configuration.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

export function getSupabaseClient(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase client is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local.',
    );
  }
  return supabase;
}

