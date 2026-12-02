export type DisplayLanguage = 'en' | 'ta';

export const DISPLAY_LANG_STORAGE_KEY = 'clinicflow_display_lang';

export interface DisplayCopy {
  waitingRoom: string;
  subtitle: string;
  instruction: string;
  doctor: string;
  nowServing: string;
  nextWaiting: string;
  noPatientServing: string;
  noPatientsWaiting: string;
  live: string;
  reconnecting: string;
  offline: string;
  connecting: string;
  lastUpdated: string;
  waitingForSnapshot: string;
  fullscreen: string;
  exitFullscreen: string;
  staleBanner: string;
  serviceUnavailable: string;
  serviceUnavailableHint: string;
  retryNow: string;
  enableSound: string;
  muteSound: string;
  soundOn: string;
  soundOff: string;
  testSound: string;
  tamilVoiceUnavailable: string;
  speechUnsupported: string;
  currentTimeLabel: string;
}

export const DISPLAY_TRANSLATIONS: Record<DisplayLanguage, DisplayCopy> = {
  en: {
    waitingRoom: 'Waiting Room',
    subtitle: 'Number-only live queue · Asia/Kolkata (IST)',
    instruction: 'Please proceed when your token is called',
    doctor: 'Doctor',
    nowServing: 'Now Serving',
    nextWaiting: 'Next Waiting',
    noPatientServing: 'No patient currently serving',
    noPatientsWaiting: 'No patients waiting',
    live: 'Live',
    reconnecting: 'Reconnecting',
    offline: 'Offline',
    connecting: 'Connecting',
    lastUpdated: 'Synced',
    waitingForSnapshot: 'Waiting for snapshot',
    fullscreen: 'Fullscreen',
    exitFullscreen: 'Exit Fullscreen',
    staleBanner:
      'Connection interrupted. Showing last confirmed queue numbers while reconnecting.',
    serviceUnavailable: 'Unable to reach queue display service',
    serviceUnavailableHint: 'Please check network connectivity or retry.',
    retryNow: 'Retry Now',
    enableSound: 'Enable Sound',
    muteSound: 'Mute Sound',
    soundOn: 'Sound: On',
    soundOff: 'Sound: Muted',
    testSound: 'Test Sound',
    tamilVoiceUnavailable:
      'Tamil voice is unavailable on this browser/device. Visual updates continue normally.',
    speechUnsupported:
      'Voice announcements are not supported in this browser.',
    currentTimeLabel: 'Clinic Time (IST)',
  },
  ta: {
    waitingRoom: 'காத்திருப்பு அறை',
    subtitle: 'எண் அடிப்படையிலான நேரலை வரிசை · IST',
    instruction: 'உங்கள் எண் அழைக்கப்படும்போது செல்லவும்',
    doctor: 'மருத்துவர்',
    nowServing: 'தற்போது அழைக்கப்படும் எண்',
    nextWaiting: 'அடுத்த எண்கள்',
    noPatientServing: 'தற்போது நோயாளி யாரும் அழைக்கப்படவில்லை',
    noPatientsWaiting: 'காத்திருப்பில் நோயாளிகள் இல்லை',
    live: 'நேரலை',
    reconnecting: 'மீண்டும் இணைக்கப்படுகிறது',
    offline: 'இணைப்பு இல்லை',
    connecting: 'இணைக்கப்படுகிறது',
    lastUpdated: 'புதுப்பிப்பு',
    waitingForSnapshot: 'தகவலுக்காக காத்திருக்கிறது',
    fullscreen: 'முழுத்திரை',
    exitFullscreen: 'முழுத்திரையை வெளியேறு',
    staleBanner:
      'இணைப்பு தற்காலிகமாக துண்டிக்கப்பட்டது. கடைசியாக உறுதிப்படுத்தப்பட்ட எண்கள் காட்டப்படுகின்றன.',
    serviceUnavailable: 'காட்சித் திரை சேவையை அணுக முடியவில்லை',
    serviceUnavailableHint: 'இணைய இணைப்பை சரிபார்த்து மீண்டும் முயற்சிக்கவும்.',
    retryNow: 'மீண்டும் முயற்சிக்கவும்',
    enableSound: 'ஒலி இயக்கு',
    muteSound: 'ஒலி நிறுத்து',
    soundOn: 'ஒலி இயக்கத்தில்',
    soundOff: 'ஒலி நிறுத்தம்',
    testSound: 'ஒலி சோதனை',
    tamilVoiceUnavailable:
      'இந்த உலாவியில் தமிழ் குரல் வசதி இல்லை. திரை எண்கள் தொடர்ந்து புதுப்பிக்கப்படும்.',
    speechUnsupported:
      'இந்த உலாவியில் குரல் அறிவிப்பு வசதி இல்லை.',
    currentTimeLabel: 'நேரம் (IST)',
  },
};

export function translateDoctorLabel(
  label: string,
  language: DisplayLanguage,
): string {
  if (language === 'en') return label;

  const match = label.trim().match(/^Doctor\s+(\d+)$/i);
  if (match) {
    return `${DISPLAY_TRANSLATIONS.ta.doctor} ${match[1]}`;
  }
  return label;
}

export function readStoredDisplayLanguage(): DisplayLanguage {
  try {
    const stored = window.localStorage.getItem(DISPLAY_LANG_STORAGE_KEY);
    return stored === 'ta' ? 'ta' : 'en';
  } catch {
    return 'en';
  }
}

export function saveDisplayLanguage(language: DisplayLanguage): void {
  try {
    window.localStorage.setItem(DISPLAY_LANG_STORAGE_KEY, language);
  } catch {
    // Ignore storage errors in restricted environments
  }
}
