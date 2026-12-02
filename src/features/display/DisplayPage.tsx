import { Maximize2, Minimize2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BrandLogo } from '../../components/brand/BrandLogo';
import { formatIstTime, formatTokenNumber } from '../../lib/time';
import {
  DISPLAY_TRANSLATIONS,
  readStoredDisplayLanguage,
  saveDisplayLanguage,
  translateDoctorLabel,
  type DisplayLanguage,
} from './displayTranslations';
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

  const prevTokensRef = useRef<Record<string, number | null>>({});
  const copy = DISPLAY_TRANSLATIONS[language];

  useEffect(() => {
    const previousLang = document.documentElement.lang;
    document.documentElement.lang = language;
    return () => {
      document.documentElement.lang = previousLang || 'en';
    };
  }, [language]);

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

  function handleLanguageChange(nextLang: DisplayLanguage) {
    setLanguage(nextLang);
    saveDisplayLanguage(nextLang);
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
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-4">
            <BrandLogo tone="dark" size="md" />
            <div className="hidden h-7 w-px bg-white/15 sm:block" />
            <div>
              <h1 className="font-heading text-lg font-semibold tracking-tight text-[#F5F2EB] sm:text-xl">
                {copy.waitingRoom}
              </h1>
              <p className="text-xs text-[#DCE7D7]/80">{copy.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {/* Bilingual language switch */}
            <div
              className="inline-flex rounded-lg border border-white/15 bg-[#0F2A25] p-0.5"
              role="group"
              aria-label="Language selection"
            >
              <button
                type="button"
                onClick={() => handleLanguageChange('en')}
                aria-pressed={language === 'en'}
                className={`min-h-[40px] rounded-md px-3 text-xs font-semibold transition-colors ${
                  language === 'en'
                    ? 'bg-[#D0E787] text-[#173D36]'
                    : 'text-[#DCE7D7] hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => handleLanguageChange('ta')}
                aria-pressed={language === 'ta'}
                className={`min-h-[40px] rounded-md px-3 text-xs font-semibold transition-colors ${
                  language === 'ta'
                    ? 'bg-[#D0E787] text-[#173D36]'
                    : 'text-[#DCE7D7] hover:text-white'
                }`}
              >
                தமிழ்
              </button>
            </div>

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

            <span className="text-xs text-[#DCE7D7]/80 tabular-nums">
              {lastUpdatedAt
                ? `${copy.lastUpdated}: ${formatIstTime(lastUpdatedAt)}`
                : copy.waitingForSnapshot}
            </span>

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

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-6 sm:px-8 sm:py-8">
        <p
          className="mb-6 text-center text-sm font-medium text-[#D0E787] sm:text-base"
          data-testid="display-instruction"
        >
          {copy.instruction}
        </p>

        {connectionStatus === 'reconnecting' ? (
          <div
            className="mb-6 rounded-xl border border-[#C77C59]/50 bg-[#C77C59]/15 px-4 py-3 text-sm text-[#F5D6C6]"
            role="status"
          >
            {copy.staleBanner}
          </div>
        ) : null}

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
            className="grid gap-6 lg:grid-cols-2"
            role="status"
            aria-label="Loading waiting-room display"
          >
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-2xl border border-white/10 bg-[#173D36]"
              />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            {panels.map((panel) => {
              const displayDoctorName = translateDoctorLabel(
                panel.doctor_label,
                language,
              );
              const highlightKey = highlightedDoctors[panel.doctor_label] ?? 0;

              return (
                <section
                  key={panel.doctor_label}
                  aria-label={displayDoctorName}
                  className="flex flex-col justify-between rounded-2xl border border-white/15 bg-[#173D36] p-6 sm:p-8"
                >
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <h2 className="font-heading text-2xl font-bold text-[#F5F2EB] sm:text-3xl">
                      {displayDoctorName}
                    </h2>
                    <span className="rounded-md bg-white/10 px-3 py-1 text-xs font-semibold tracking-wider text-[#DCE7D7] uppercase">
                      {copy.doctor}
                    </span>
                  </div>

                  <div
                    key={`${panel.doctor_label}-${highlightKey}`}
                    className={`my-8 rounded-xl py-3 text-center ${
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
                          fontSize: 'clamp(4rem, 8.5vw, 7rem)',
                          lineHeight: 1,
                        }}
                        data-testid={`current-token-${panel.doctor_label}`}
                      >
                        {formatTokenNumber(panel.current_token)}
                      </p>
                    ) : (
                      <div className="mt-4 space-y-2">
                        <p className="font-token text-4xl font-bold text-white/25 sm:text-5xl">
                          &mdash;
                        </p>
                        <p className="text-sm text-[#DCE7D7]/80">
                          {copy.noPatientServing}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-white/10 pt-5">
                    <p className="text-xs font-semibold tracking-widest text-[#DCE7D7]/80 uppercase">
                      {copy.nextWaiting}
                    </p>
                    {panel.next_tokens.length === 0 ? (
                      <p className="mt-3 text-sm text-[#DCE7D7]/80">
                        {copy.noPatientsWaiting}
                      </p>
                    ) : (
                      <div
                        className="mt-3 grid grid-cols-3 gap-3"
                        data-testid={`next-tokens-${panel.doctor_label}`}
                      >
                        {[0, 1, 2].map((slot) => {
                          const tok = panel.next_tokens[slot];
                          return (
                            <div
                              key={slot}
                              className={`font-token flex min-h-[64px] items-center justify-center rounded-xl border text-2xl font-bold sm:text-3xl ${
                                tok !== undefined
                                  ? 'border-[#D0E787]/35 bg-[#0F2A25] text-[#F5F2EB]'
                                  : 'border-white/10 bg-[#0F2A25]/45 text-white/25'
                              }`}
                            >
                              {tok !== undefined ? formatTokenNumber(tok) : '—'}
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
      </main>
    </div>
  );
}
