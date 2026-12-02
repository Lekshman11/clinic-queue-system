import { formatTokenNumber } from '../../lib/time';
import { translateDoctorLabel, type DisplayLanguage } from './displayTranslations';
import type { PublicDoctorQueue } from './displayTypes';

export interface SpeechVoiceLike {
  name: string;
  lang: string;
  localService?: boolean;
}

export interface QueuedAnnouncement {
  doctorLabel: string;
  tokenNo: number;
  dateKey: string;
}

const EN_DIGITS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
];

const TA_DIGITS = [
  'பூஜ்ஜியம்',
  'ஒன்று',
  'இரண்டு',
  'மூன்று',
  'நான்கு',
  'ஐந்து',
  'ஆறு',
  'ஏழு',
  'எட்டு',
  'ஒன்பது',
];

function normalizeLangTag(lang: string): string {
  return lang.replace(/_/g, '-').trim().toLowerCase();
}

export function getIstDateKey(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function selectVoiceForLanguage<T extends SpeechVoiceLike>(
  voices: readonly T[],
  language: DisplayLanguage,
): T | null {
  if (voices.length === 0) return null;

  const targetExact = language === 'ta' ? 'ta-in' : 'en-in';
  const targetPrefix = language === 'ta' ? 'ta' : 'en';

  const matching = voices.filter((v) => {
    const norm = normalizeLangTag(v.lang);
    if (norm === targetPrefix || norm.startsWith(`${targetPrefix}-`)) {
      return true;
    }
    if (language === 'ta' && v.name.toLowerCase().includes('tamil')) {
      return true;
    }
    return false;
  });
  if (matching.length === 0) return null;

  const exactLocal = matching.find(
    (v) => normalizeLangTag(v.lang) === targetExact && v.localService,
  );
  if (exactLocal) return exactLocal;

  const exactAny = matching.find(
    (v) => normalizeLangTag(v.lang) === targetExact,
  );
  if (exactAny) return exactAny;

  const prefixLocal = matching.find((v) => v.localService);
  if (prefixLocal) return prefixLocal;

  return matching[0];
}

function speakDigits(padded: string, digits: readonly string[]): string {
  return padded
    .split('')
    .map((ch) => digits[Number(ch)] ?? ch)
    .join(' ');
}

function translateDoctorForTamilSpeech(doctorLabel: string): string {
  const taDoctor = translateDoctorLabel(doctorLabel, 'ta');
  return taDoctor.replace(/\b(\d)\b/g, (_, d: string) => TA_DIGITS[Number(d)] ?? d);
}

export function formatAnnouncementText(
  tokenNo: number,
  doctorLabel: string,
  language: DisplayLanguage,
): string {
  const padded = formatTokenNumber(tokenNo);

  if (language === 'ta') {
    const spokenDigits = speakDigits(padded, TA_DIGITS);
    const taDoctor = translateDoctorForTamilSpeech(doctorLabel);
    return `வரிசை எண் ${spokenDigits}. ${taDoctor} அறைக்குச் செல்லவும்.`;
  }

  const spokenDigits = speakDigits(padded, EN_DIGITS);
  return `Token number ${spokenDigits}. Please proceed to ${doctorLabel}.`;
}

export function diffNewlyServingTokens(params: {
  panels: readonly PublicDoctorQueue[];
  previousByDoctor: Record<string, { dateKey: string; token: number | null }>;
  dateKey: string;
  baselineReady: boolean;
  isLive: boolean;
}): {
  announcements: QueuedAnnouncement[];
  nextByDoctor: Record<string, { dateKey: string; token: number | null }>;
} {
  const { panels, previousByDoctor, dateKey, baselineReady, isLive } = params;
  const nextByDoctor: Record<
    string,
    { dateKey: string; token: number | null }
  > = { ...previousByDoctor };
  const announcements: QueuedAnnouncement[] = [];

  for (const panel of panels) {
    const prev = previousByDoctor[panel.doctor_label];
    nextByDoctor[panel.doctor_label] = {
      dateKey,
      token: panel.current_token,
    };

    if (!baselineReady || !isLive) {
      continue;
    }

    if (panel.current_token === null) {
      continue;
    }

    const isNewDay = !prev || prev.dateKey !== dateKey;
    const isNewToken = isNewDay || prev.token !== panel.current_token;

    if (isNewToken) {
      announcements.push({
        doctorLabel: panel.doctor_label,
        tokenNo: panel.current_token,
        dateKey,
      });
    }
  }

  return { announcements, nextByDoctor };
}

