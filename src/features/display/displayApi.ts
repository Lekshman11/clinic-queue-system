import { getPublicSupabaseClient } from '../../lib/publicClient';
import type { PublicDoctorQueue } from './displayTypes';

function parsePublicQueueRow(raw: unknown): PublicDoctorQueue | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;

  if (typeof record.doctor_label !== 'string') return null;

  let currentToken: number | null = null;
  if (record.current_token !== null && record.current_token !== undefined) {
    const parsed = Number(record.current_token);
    if (!Number.isInteger(parsed) || parsed <= 0) return null;
    currentToken = parsed;
  }

  if (!Array.isArray(record.next_tokens)) return null;
  const nextTokens: number[] = [];
  for (const item of record.next_tokens.slice(0, 3)) {
    const parsed = Number(item);
    if (Number.isInteger(parsed) && parsed > 0) {
      nextTokens.push(parsed);
    }
  }

  return {
    doctor_label: record.doctor_label,
    current_token: currentToken,
    next_tokens: nextTokens,
  };
}

export async function fetchPublicQueue(): Promise<PublicDoctorQueue[]> {
  const client = getPublicSupabaseClient();
  const { data, error } = await client.rpc('get_public_queue');

  if (error || !Array.isArray(data)) {
    throw new Error('Unable to load public queue snapshot.');
  }

  const sanitized: PublicDoctorQueue[] = [];
  for (const row of data) {
    const parsed = parsePublicQueueRow(row);
    if (parsed) {
      sanitized.push(parsed);
    }
  }

  return sanitized;
}

