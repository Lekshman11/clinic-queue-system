import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';

export const isPublicClientConfigured =
  supabaseUrl.length > 0 && supabasePublishableKey.length > 0;

/**
 * Dedicated anonymous Supabase client for the public waiting-room display.
 * Session persistence and token refresh are disabled so it never reuses staff auth.
 */
export const publicClient: SupabaseClient | null = isPublicClientConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    })
  : null;

export function getPublicSupabaseClient(): SupabaseClient {
  if (!publicClient) {
    throw new Error('Public Supabase client is not configured.');
  }
  return publicClient;
}

