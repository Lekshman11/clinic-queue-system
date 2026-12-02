import type { DeskDoctorOption, DeskVisitRecord } from './deskTypes';

export interface AverageWaitResult {
  averageSeconds: number;
  sampleSize: number;
}

export interface CompletionRateResult {
  completed: number;
  total: number;
  percentage: number;
}

export interface HourlyArrivalBucket {
  hour24: number;
  label: string;
  count: number;
}

export interface DoctorWorkloadItem {
  doctorId: string;
  doctorLabel: string;
  waiting: number;
  serving: number;
  completed: number;
  total: number;
}

export interface LongestCurrentWaitResult {
  elapsedSeconds: number;
  tokenNo: number;
}

const istHourFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  hour: 'numeric',
  hour12: false,
});

export function getIstHour(iso: string): number | null {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return null;
  const raw = Number(istHourFormatter.format(new Date(ms)));
  if (!Number.isFinite(raw)) return null;
  return raw % 24;
}

export function formatHourAmPm(hour24: number): string {
  const h = ((hour24 % 24) + 24) % 24;
  if (h === 0) return '12 AM';
  if (h < 12) return `${h} AM`;
  if (h === 12) return '12 PM';
  return `${h - 12} PM`;
}

export function formatWaitDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  if (mins === 0) return `${secs}s`;
  if (mins < 60) return `${mins}m ${String(secs).padStart(2, '0')}s`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m`;
}

export function computeAverageWaitTime(
  visits: readonly DeskVisitRecord[],
): AverageWaitResult | null {
  let sumSeconds = 0;
  let sampleSize = 0;

  for (const visit of visits) {
    if (
      (visit.status !== 'serving' && visit.status !== 'completed') ||
      !visit.called_at
    ) {
      continue;
    }

    const regMs = Date.parse(visit.registered_at);
    const callMs = Date.parse(visit.called_at);
    if (Number.isNaN(regMs) || Number.isNaN(callMs) || callMs < regMs) {
      continue;
    }

    sumSeconds += (callMs - regMs) / 1000;
    sampleSize += 1;
  }

  if (sampleSize === 0) return null;

  return {
    averageSeconds: Math.round(sumSeconds / sampleSize),
    sampleSize,
  };
}

export function computeCompletionRate(
  visits: readonly DeskVisitRecord[],
): CompletionRateResult {
  const total = visits.length;
  if (total === 0) {
    return { completed: 0, total: 0, percentage: 0 };
  }

  let completed = 0;
  for (const visit of visits) {
    if (visit.status === 'completed') completed += 1;
  }

  return {
    completed,
    total,
    percentage: Math.round((completed / total) * 100),
  };
}

export function computeHourlyArrivalsIst(
  visits: readonly DeskVisitRecord[],
): HourlyArrivalBucket[] {
  const countsByHour = new Map<number, number>();
  let minHour = 23;
  let maxHour = 0;
  let validCount = 0;

  for (const visit of visits) {
    const hour = getIstHour(visit.registered_at);
    if (hour === null) continue;
    countsByHour.set(hour, (countsByHour.get(hour) ?? 0) + 1);
    if (hour < minHour) minHour = hour;
    if (hour > maxHour) maxHour = hour;
    validCount += 1;
  }

  if (validCount === 0) return [];

  // Ensure at least a 4-hour span when arrivals cluster in 1–2 hours
  let startHour = minHour;
  let endHour = maxHour;
  while (endHour - startHour < 3 && (startHour > 0 || endHour < 23)) {
    if (endHour < 23) endHour += 1;
    else if (startHour > 0) startHour -= 1;
  }

  const buckets: HourlyArrivalBucket[] = [];
  for (let h = startHour; h <= endHour; h += 1) {
    buckets.push({
      hour24: h,
      label: formatHourAmPm(h),
      count: countsByHour.get(h) ?? 0,
    });
  }

  return buckets;
}

export function computeDoctorWorkload(
  visits: readonly DeskVisitRecord[],
  doctors: readonly DeskDoctorOption[],
): DoctorWorkloadItem[] {
  const map = new Map<string, DoctorWorkloadItem>();

  for (const doc of doctors) {
    map.set(doc.id, {
      doctorId: doc.id,
      doctorLabel: doc.display_label,
      waiting: 0,
      serving: 0,
      completed: 0,
      total: 0,
    });
  }

  for (const visit of visits) {
    const entry = map.get(visit.doctor_id);
    if (!entry) continue;
    if (visit.status === 'waiting') entry.waiting += 1;
    else if (visit.status === 'serving') entry.serving += 1;
    else if (visit.status === 'completed') entry.completed += 1;
    entry.total += 1;
  }

  return Array.from(map.values()).sort((a, b) =>
    a.doctorLabel.localeCompare(b.doctorLabel),
  );
}

export function computeLongestCurrentWait(
  visits: readonly DeskVisitRecord[],
  nowMs: number = Date.now(),
): LongestCurrentWaitResult | null {
  let maxSeconds = -1;
  let tokenNo = 0;

  for (const visit of visits) {
    if (visit.status !== 'waiting') continue;
    const regMs = Date.parse(visit.registered_at);
    if (Number.isNaN(regMs)) continue;
    // Clamp minor server/client clock skew or just-mounted nowMs to 0s rather than dropping the waiting patient
    const elapsed = Math.max(0, Math.floor((nowMs - regMs) / 1000));
    if (elapsed > maxSeconds) {
      maxSeconds = elapsed;
      tokenNo = visit.token_no;
    }
  }

  if (maxSeconds < 0) return null;
  return { elapsedSeconds: maxSeconds, tokenNo };
}

