import { describe, expect, it } from 'vitest';
import {
  computeElapsedSeconds,
  formatElapsedDuration,
} from '../consultationTimer';

describe('consultationTimer', () => {
  it('computes elapsed seconds from called_at and clamps negative values', () => {
    const nowMs = Date.parse('2026-12-02T05:00:00Z');
    expect(computeElapsedSeconds('2026-12-02T04:55:30Z', nowMs)).toBe(270);
    expect(computeElapsedSeconds('2026-12-02T05:01:00Z', nowMs)).toBe(0);
    expect(computeElapsedSeconds(null, nowMs)).toBeNull();
    expect(computeElapsedSeconds('not-a-date', nowMs)).toBeNull();
  });

  it('formats elapsed durations as MM:SS and HH:MM:SS', () => {
    expect(formatElapsedDuration(null)).toBe('—');
    expect(formatElapsedDuration(0)).toBe('00:00');
    expect(formatElapsedDuration(270)).toBe('04:30');
    expect(formatElapsedDuration(3665)).toBe('01:01:05');
  });
});

