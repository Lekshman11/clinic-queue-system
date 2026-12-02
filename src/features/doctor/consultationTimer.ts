export function computeElapsedSeconds(
  calledAt: string | null | undefined,
  nowMs: number = Date.now(),
): number | null {
  if (!calledAt) return null;
  const calledMs = Date.parse(calledAt);
  if (Number.isNaN(calledMs)) return null;
  return Math.max(0, Math.floor((nowMs - calledMs) / 1000));
}

export function formatElapsedDuration(totalSeconds: number | null): string {
  if (totalSeconds === null || !Number.isFinite(totalSeconds)) return '—';
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;

  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

