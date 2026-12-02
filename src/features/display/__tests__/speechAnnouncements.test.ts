import { describe, expect, it } from 'vitest';
import {
  diffNewlyServingTokens,
  formatAnnouncementText,
  selectVoiceForLanguage,
} from '../speechAnnouncements';

describe('speechAnnouncements', () => {
  it('formats English and Tamil announcements without patient PII', () => {
    expect(formatAnnouncementText(7, 'Doctor 1', 'en')).toBe(
      'Token number zero zero seven. Please proceed to Doctor 1.',
    );
    expect(formatAnnouncementText(7, 'Doctor 1', 'ta')).toBe(
      'வரிசை எண் பூஜ்ஜியம் பூஜ்ஜியம் ஏழு. மருத்துவர் ஒன்று அறைக்குச் செல்லவும்.',
    );
  });

  it('selects local en-IN/ta-IN voices (including ta_IN/ta-LK normalization) and returns null when Tamil voice is missing', () => {
    const voices = [
      { name: 'English US', lang: 'en-US', localService: true },
      { name: 'English India', lang: 'en-IN', localService: true },
    ];
    expect(selectVoiceForLanguage(voices, 'en')?.name).toBe('English India');
    expect(selectVoiceForLanguage(voices, 'ta')).toBeNull();

    const withUnderscoreTamil = [
      ...voices,
      { name: 'Tamil India', lang: 'ta_IN', localService: true },
    ];
    expect(selectVoiceForLanguage(withUnderscoreTamil, 'ta')?.name).toBe(
      'Tamil India',
    );

    const withSriLankaTamil = [
      ...voices,
      { name: 'Tamil LK', lang: 'ta-LK', localService: false },
    ];
    expect(selectVoiceForLanguage(withSriLankaTamil, 'ta')?.name).toBe(
      'Tamil LK',
    );
  });

  it('suppresses initial baseline, duplicates, nulls, stale snapshots, and supports simultaneous calls and new IST days', () => {
    const initial = diffNewlyServingTokens({
      panels: [
        { doctor_label: 'Doctor 1', current_token: 3, next_tokens: [] },
        { doctor_label: 'Doctor 2', current_token: null, next_tokens: [] },
      ],
      previousByDoctor: {},
      dateKey: '2026-12-02',
      baselineReady: false,
      isLive: true,
    });
    expect(initial.announcements).toEqual([]);

    // Identical snapshot -> no duplicate announcement
    const dup = diffNewlyServingTokens({
      panels: [
        { doctor_label: 'Doctor 1', current_token: 3, next_tokens: [] },
        { doctor_label: 'Doctor 2', current_token: null, next_tokens: [] },
      ],
      previousByDoctor: initial.nextByDoctor,
      dateKey: '2026-12-02',
      baselineReady: true,
      isLive: true,
    });
    expect(dup.announcements).toEqual([]);

    // Stale / disconnected snapshot -> suppressed
    const stale = diffNewlyServingTokens({
      panels: [
        { doctor_label: 'Doctor 1', current_token: 4, next_tokens: [] },
      ],
      previousByDoctor: initial.nextByDoctor,
      dateKey: '2026-12-02',
      baselineReady: true,
      isLive: false,
    });
    expect(stale.announcements).toEqual([]);

    // Simultaneous new calls for Doctor 1 and Doctor 2
    const both = diffNewlyServingTokens({
      panels: [
        { doctor_label: 'Doctor 1', current_token: 4, next_tokens: [] },
        { doctor_label: 'Doctor 2', current_token: 5, next_tokens: [] },
      ],
      previousByDoctor: initial.nextByDoctor,
      dateKey: '2026-12-02',
      baselineReady: true,
      isLive: true,
    });
    expect(both.announcements).toEqual([
      { doctorLabel: 'Doctor 1', tokenNo: 4, dateKey: '2026-12-02' },
      { doctorLabel: 'Doctor 2', tokenNo: 5, dateKey: '2026-12-02' },
    ]);

    // IST date rollover: repeated token 4 on next day IS announced
    const nextDay = diffNewlyServingTokens({
      panels: [
        { doctor_label: 'Doctor 1', current_token: 4, next_tokens: [] },
      ],
      previousByDoctor: both.nextByDoctor,
      dateKey: '2026-12-03',
      baselineReady: true,
      isLive: true,
    });
    expect(nextDay.announcements).toEqual([
      { doctorLabel: 'Doctor 1', tokenNo: 4, dateKey: '2026-12-03' },
    ]);
  });
});

