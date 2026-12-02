import {
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BrandLogo } from '../../components/brand/BrandLogo';
import {
  formatIstDate,
  formatIstTime,
  formatTokenNumber,
} from '../../lib/time';
import {
  DISPLAY_TRANSLATIONS,
  readStoredDisplayLanguage,
  saveDisplayLanguage,
  translateDoctorLabel,
  type DisplayLanguage,
} from './displayTranslations';
import {
  diffNewlyServingTokens,
  formatAnnouncementText,
  getIstDateKey,
  isSpeechSynthesisSupported,
  selectVoiceForLanguage,
  type QueuedAnnouncement,
} from './speechAnnouncements';
import { usePublicQueue } from './usePublicQueue';

export function DisplayPage() {
  const { panels, connectionStatus, lastUpdatedAt, refreshNow } =
    usePublicQueue();
  const [language, setLanguage] = useState<DisplayLanguage>(() =>
    readStoredDisplayLanguage(),
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [highlightedDoctors, setHighlightedDoctors] = useState<
    Record<string, number>
  >({});

  // Independent IST wall-clock (distinct from API sync time)
  const [clockNow, setClockNow] = useState(() => new Date());

  // Sound / speech synthesis state (disabled by default)
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const speechSupported = isSpeechSynthesisSupported();

  const prevTokensRef = useRef<Record<string, number | null>>({});
  const speechBaselineRef = useRef<
    Record<string, { dateKey: string; token: number | null }>
  >({});
  const baselineReadyRef = useRef<boolean>(false);
  const speechQueueRef = useRef<QueuedAnnouncement[]>([]);
  const isSpeakingRef = useRef<boolean>(false);
  const latestPanelsRef = useRef(panels);

  useEffect(() => {
    latestPanelsRef.current = panels;
  }, [panels]);

  const copy = DISPLAY_TRANSLATIONS[language];

  const selectedVoice = speechSupported
    ? selectVoiceForLanguage(voices, language)
    : null;
  const tamilVoiceMissing =
    soundEnabled && speechSupported && language === 'ta' && !selectedVoice;

  // 1-second IST wall clock
  useEffect(() => {
    const id = window.setInterval(() => setClockNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Document lang attribute sync
  useEffect(() => {
    const previousLang = document.documentElement.lang;
    document.documentElement.lang = language;
    return () => {
      document.documentElement.lang = previousLang || 'en';
    };
  }, [language]);

  // Discover SpeechSynthesis voices
  useEffect(() => {
    if (!speechSupported) return;

    const updateVoices = () => {
      setVoices(window.speechSynthesis.getVoices());
    };

    updateVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', updateVoices);
    return () => {
      window.speechSynthesis?.removeEventListener?.(
        'voiceschanged',
        updateVoices,
      );
      window.speechSynthesis?.cancel();
    };
  }, [speechSupported]);

  // Subtle token-change highlight
  useEffect(() => {
    const changed: Record<string, number> = {};
    for (const panel of panels) {
      const prev = prevTokensRef.current[panel.doctor_label];
      if (
        prev !== undefined &&
        panel.current_token !== null &&
        panel.current_token !== prev
      ) {
        changed[panel.doctor_label] = Date.now();
      }
      prevTokensRef.current[panel.doctor_label] = panel.current_token;
    }

    if (Object.keys(changed).length > 0) {
      Promise.resolve().then(() => {
        setHighlightedDoctors((prev) => ({ ...prev, ...changed }));
      });
    }
  }, [panels]);

  const processQueueRef = useRef<() => void>(() => {});

  const processSpeechQueue = useCallback(() => {
    if (!soundEnabled || !speechSupported || isSpeakingRef.current) {
      return;
    }

    if (language === 'ta' && !selectedVoice) {
      speechQueueRef.current = [];
      return;
    }

    let next: QueuedAnnouncement | undefined;
    while (speechQueueRef.current.length > 0) {
      const candidate = speechQueueRef.current.shift();
      if (!candidate) continue;
      const currentPanel = latestPanelsRef.current.find(
        (p) => p.doctor_label === candidate.doctorLabel,
      );
      if (currentPanel && currentPanel.current_token === candidate.tokenNo) {
        next = candidate;
        break;
      }
    }

    if (!next) return;

    const utterance = new SpeechSynthesisUtterance(
      formatAnnouncementText(next.tokenNo, next.doctorLabel, language),
    );
    utterance.lang = language === 'ta' ? 'ta-IN' : 'en-IN';
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    isSpeakingRef.current = true;
    utterance.onend = () => {
      isSpeakingRef.current = false;
      processQueueRef.current();
    };
    utterance.onerror = () => {
      isSpeakingRef.current = false;
      processQueueRef.current();
    };

    window.speechSynthesis.speak(utterance);
  }, [language, selectedVoice, soundEnabled, speechSupported]);

  useEffect(() => {
    processQueueRef.current = processSpeechQueue;
  }, [processSpeechQueue]);

  // Queue announcements only for newly serving tokens when live & sound enabled
  useEffect(() => {
    const todayKey = getIstDateKey();
    const { announcements, nextByDoctor } = diffNewlyServingTokens({
      panels,
      previousByDoctor: speechBaselineRef.current,
      dateKey: todayKey,
      baselineReady: baselineReadyRef.current && soundEnabled,
      isLive: connectionStatus === 'live',
    });

    speechBaselineRef.current = nextByDoctor;
    if (panels.length > 0 && connectionStatus === 'live') {
      baselineReadyRef.current = true;
    }

    if (soundEnabled && announcements.length > 0) {
      speechQueueRef.current.push(...announcements);
      processSpeechQueue();
    }
  }, [connectionStatus, panels, processSpeechQueue, soundEnabled]);

  function handleLanguageChange(nextLang: DisplayLanguage) {
    setLanguage(nextLang);
    saveDisplayLanguage(nextLang);
    if (speechSupported) {
      speechQueueRef.current = [];
      isSpeakingRef.current = false;
      window.speechSynthesis.cancel();
    }
  }

  function handleToggleSound() {
    if (!speechSupported) return;
    if (soundEnabled) {
      setSoundEnabled(false);
      speechQueueRef.current = [];
      isSpeakingRef.current = false;
      window.speechSynthesis.cancel();
    } else {
      // Establish fresh baseline on enable so existing serving tokens are not re-spoken
      const todayKey = getIstDateKey();
      const { nextByDoctor } = diffNewlyServingTokens({
        panels,
        previousByDoctor: {},
        dateKey: todayKey,
        baselineReady: false,
        isLive: connectionStatus === 'live',
      });
      speechBaselineRef.current = nextByDoctor;
      baselineReadyRef.current = true;
      setSoundEnabled(true);
    }
  }

  function handleTestSound() {
    if (!speechSupported || !soundEnabled) return;
    if (language === 'ta' && !selectedVoice) return;

    window.speechSynthesis.cancel();
    const firstDoctor = panels[0]?.doctor_label ?? 'Doctor 1';
    const utterance = new SpeechSynthesisUtterance(
      formatAnnouncementText(1, firstDoctor, language),
    );
    utterance.lang = language === 'ta' ? 'ta-IN' : 'en-IN';
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    window.speechSynthesis.speak(utterance);
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
          setIsFullscreen(true);
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
  }

  return (
    <div
      lang={language}
      className="flex min-h-screen flex-col bg-[#0F2A25] text-[#F5F2EB]"
    >
      <header className="border-b border-white/10 bg-[#173D36]">
        <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8 lg:px-10">
          <div className="flex items-center gap-4">
            <BrandLogo tone="dark" size="md" />
            <div className="hidden h-8 w-px bg-white/15 sm:block" />
            <div>
              <h1 className="font-heading text-lg font-bold tracking-tight text-[#F5F2EB] sm:text-xl">
                {copy.waitingRoom}
              </h1>
              <p className="text-xs text-[#DCE7D7]/80">{copy.subtitle}</p>
            </div>
          </div>

          {/* Prominent Independent IST Clock + Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="hidden rounded-lg border border-white/15 bg-[#0F2A25] px-3.5 py-1.5 text-right md:block"
              aria-label={copy.currentTimeLabel}
              data-testid="display-ist-clock"
            >
              <span className="block text-[10px] font-semibold tracking-wider text-[#DCE7D7]/70 uppercase">
                {copy.currentTimeLabel}
              </span>
              <span className="font-token text-sm font-bold text-[#F5F2EB]">
                {formatIstDate(clockNow)} · {formatIstTime(clockNow.toISOString())}
              </span>
            </div>

            {/* Bilingual language switch */}
            <div
              className="inline-flex rounded-lg border border-white/20 bg-[#0F2A25] p-0.5"
              role="group"
              aria-label="Language selection"
            >
              <button
                type="button"
                onClick={() => handleLanguageChange('en')}
                aria-pressed={language === 'en'}
                className={`min-h-[40px] rounded-md px-3.5 text-xs font-bold transition-colors ${
                  language === 'en'
                    ? 'bg-[#D0E787] text-[#173D36] ring-1 ring-[#D0E787]'
                    : 'bg-transparent text-[#DCE7D7]/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => handleLanguageChange('ta')}
                aria-pressed={language === 'ta'}
                className={`min-h-[40px] rounded-md px-3.5 text-xs font-bold transition-colors ${
                  language === 'ta'
                    ? 'bg-[#D0E787] text-[#173D36] ring-1 ring-[#D0E787]'
                    : 'bg-transparent text-[#DCE7D7]/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                தமிழ்
              </button>
            </div>

            {/* Sound Controls */}
            <button
              type="button"
              onClick={handleToggleSound}
              disabled={!speechSupported}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? copy.muteSound : copy.enableSound}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-45 ${
                soundEnabled
                  ? 'border-[#D0E787] bg-[#D0E787]/15 text-[#D0E787]'
                  : 'border-white/20 bg-white/5 text-[#DCE7D7] hover:bg-white/10'
              }`}
              data-testid="sound-toggle-btn"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{soundEnabled ? copy.soundOn : copy.soundOff}</span>
            </button>

            {soundEnabled && speechSupported && !tamilVoiceMissing ? (
              <button
                type="button"
                onClick={handleTestSound}
                className="inline-flex min-h-[44px] items-center rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-xs font-medium text-[#DCE7D7] hover:bg-white/15"
              >
                {copy.testSound}
              </button>
            ) : null}

            {/* Live / Reconnecting Badge */}
            {connectionStatus === 'live' ? (
              <span
                className="inline-flex items-center gap-2 rounded-md border border-[#D0E787]/40 bg-[#D0E787]/15 px-3 py-1.5 text-xs font-semibold text-[#D0E787]"
                data-testid="display-status-badge"
              >
                <span className="h-2 w-2 rounded-full bg-[#D0E787]" />
                {copy.live}
              </span>
            ) : connectionStatus === 'reconnecting' ? (
              <span
                className="inline-flex items-center gap-2 rounded-md border border-[#C77C59]/60 bg-[#C77C59]/20 px-3 py-1.5 text-xs font-semibold text-[#F5D6C6]"
                data-testid="display-status-badge"
                role="status"
              >
                <span className="h-2 w-2 rounded-full bg-[#C77C59]" />
                {copy.reconnecting}
              </span>
            ) : connectionStatus === 'error' ? (
              <span
                className="inline-flex items-center gap-2 rounded-md border border-[#C77C59] bg-[#C77C59]/25 px-3 py-1.5 text-xs font-semibold text-[#F5D6C6]"
                data-testid="display-status-badge"
                role="alert"
              >
                {copy.offline}
              </span>
            ) : (
              <span
                className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#DCE7D7]"
                data-testid="display-status-badge"
              >
                {copy.connecting}
              </span>
            )}

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#F5F2EB] transition-colors hover:bg-white/15"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isFullscreen ? copy.exitFullscreen : copy.fullscreen}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1680px] flex-1 flex-col justify-between px-4 py-6 sm:px-8 lg:px-10 lg:py-8">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p
              className="text-sm font-medium text-[#D0E787] sm:text-base lg:text-lg"
              data-testid="display-instruction"
            >
              {copy.instruction}
            </p>
            <span className="text-xs text-[#DCE7D7]/75 tabular-nums">
              {lastUpdatedAt
                ? `${copy.lastUpdated}: ${formatIstTime(lastUpdatedAt)}`
                : copy.waitingForSnapshot}
            </span>
          </div>

          {!speechSupported ? (
            <p className="text-xs text-[#DCE7D7]/70" role="status">
              {copy.speechUnsupported}
            </p>
          ) : tamilVoiceMissing ? (
            <div
              className="rounded-xl border border-[#C77C59]/45 bg-[#C77C59]/15 px-4 py-2.5 text-xs text-[#F5D6C6]"
              role="status"
              data-testid="tamil-voice-notice"
            >
              {copy.tamilVoiceUnavailable}
            </div>
          ) : null}

          {connectionStatus === 'reconnecting' ? (
            <div
              className="rounded-xl border border-[#C77C59]/50 bg-[#C77C59]/15 px-4 py-3 text-sm text-[#F5D6C6]"
              role="status"
            >
              {copy.staleBanner}
            </div>
          ) : null}
        </div>

        <div className="my-auto py-4">
          {connectionStatus === 'error' ? (
            <div
              className="mx-auto max-w-md rounded-2xl border border-[#C77C59]/50 bg-[#173D36] p-8 text-center"
              role="alert"
            >
              <p className="font-heading text-lg font-semibold text-[#F5F2EB]">
                {copy.serviceUnavailable}
              </p>
              <p className="mt-2 text-sm text-[#DCE7D7]">
                {copy.serviceUnavailableHint}
              </p>
              <button
                type="button"
                onClick={refreshNow}
                className="mt-5 min-h-[44px] rounded-lg bg-[#D0E787] px-5 py-2.5 text-sm font-semibold text-[#173D36] hover:bg-[#c3dd70]"
              >
                {copy.retryNow}
              </button>
            </div>
          ) : connectionStatus === 'loading' && panels.length === 0 ? (
            <div
              className="grid gap-6 lg:grid-cols-2 lg:gap-8"
              role="status"
              aria-label="Loading waiting-room display"
            >
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="h-96 animate-pulse rounded-2xl border border-white/10 bg-[#173D36]"
                />
              ))}
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
              {panels.map((panel) => {
                const displayDoctorName = translateDoctorLabel(
                  panel.doctor_label,
                  language,
                );
                const highlightKey =
                  highlightedDoctors[panel.doctor_label] ?? 0;

                return (
                  <section
                    key={panel.doctor_label}
                    aria-label={displayDoctorName}
                    className="flex min-h-[380px] flex-col justify-between rounded-2xl border border-white/15 bg-[#173D36] p-6 sm:p-8 lg:min-h-[480px] lg:p-10"
                  >
                    <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                      <h2 className="font-heading text-2xl font-bold text-[#F5F2EB] sm:text-3xl lg:text-4xl">
                        {displayDoctorName}
                      </h2>
                      <span className="shrink-0 rounded-md bg-white/10 px-3 py-1 text-xs font-semibold tracking-wider text-[#DCE7D7] uppercase">
                        {copy.doctor}
                      </span>
                    </div>

                    <div
                      key={`${panel.doctor_label}-${highlightKey}`}
                      className={`my-6 rounded-xl py-4 text-center lg:my-8 ${
                        highlightKey > 0 ? 'token-change-highlight' : ''
                      }`}
                    >
                      <p className="text-xs font-semibold tracking-widest text-[#DCE7D7]/80 uppercase sm:text-sm">
                        {copy.nowServing}
                      </p>
                      {panel.current_token !== null ? (
                        <p
                          className="font-token mt-3 font-bold tracking-tight text-[#D0E787]"
                          style={{
                            fontSize: 'clamp(4.5rem, 10vw, 8.5rem)',
                            lineHeight: 1,
                          }}
                          data-testid={`current-token-${panel.doctor_label}`}
                        >
                          {formatTokenNumber(panel.current_token)}
                        </p>
                      ) : (
                        <div className="mt-4 space-y-2">
                          <p className="font-token text-5xl font-bold text-white/25 sm:text-6xl">
                            &mdash;
                          </p>
                          <p className="text-sm text-[#DCE7D7]/80 sm:text-base">
                            {copy.noPatientServing}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="border-t border-white/10 pt-5">
                      <p className="text-xs font-semibold tracking-widest text-[#DCE7D7]/80 uppercase sm:text-sm">
                        {copy.nextWaiting}
                      </p>
                      {panel.next_tokens.length === 0 ? (
                        <p className="mt-3 text-sm text-[#DCE7D7]/80 sm:text-base">
                          {copy.noPatientsWaiting}
                        </p>
                      ) : (
                        <div
                          className="mt-3 grid grid-cols-3 gap-3 sm:gap-4"
                          data-testid={`next-tokens-${panel.doctor_label}`}
                        >
                          {[0, 1, 2].map((slot) => {
                            const tok = panel.next_tokens[slot];
                            return (
                              <div
                                key={slot}
                                className={`font-token flex min-h-[72px] items-center justify-center rounded-xl border text-2xl font-bold sm:min-h-[84px] sm:text-3xl lg:text-4xl ${
                                  tok !== undefined
                                    ? 'border-[#D0E787]/35 bg-[#0F2A25] text-[#F5F2EB]'
                                    : 'border-white/10 bg-[#0F2A25]/45 text-white/25'
                                }`}
                              >
                                {tok !== undefined
                                  ? formatTokenNumber(tok)
                                  : '—'}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
