import { useEffect, useRef, useState } from 'react';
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
      className="flex min-h-screen flex-col bg-slate-950 text-white"
    >
      <header className="border-b border-slate-800 bg-slate-900/80">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <span
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-base font-bold text-white"
              aria-hidden="true"
            >
              CF
            </span>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
                ClinicFlow · {copy.waitingRoom}
              </h1>
              <p className="text-xs text-slate-400">{copy.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {/* Bilingual language switch */}
            <div
              className="inline-flex rounded-lg border border-slate-700 bg-slate-900 p-0.5"
              role="group"
              aria-label="Language selection"
            >
              <button
                type="button"
                onClick={() => handleLanguageChange('en')}
                aria-pressed={language === 'en'}
                className={`min-h-[40px] rounded-md px-3 text-xs font-medium transition-colors ${
                  language === 'en'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => handleLanguageChange('ta')}
                aria-pressed={language === 'ta'}
                className={`min-h-[40px] rounded-md px-3 text-xs font-medium transition-colors ${
                  language === 'ta'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                தமிழ்
              </button>
            </div>

            {connectionStatus === 'live' ? (
              <span
                className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300"
                data-testid="display-status-badge"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                {copy.live}
              </span>
            ) : connectionStatus === 'reconnecting' ? (
              <span
                className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300"
                data-testid="display-status-badge"
                role="status"
              >
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                {copy.reconnecting}
              </span>
            ) : connectionStatus === 'error' ? (
              <span
                className="inline-flex items-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300"
                data-testid="display-status-badge"
                role="alert"
              >
                {copy.offline}
              </span>
            ) : (
              <span
                className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-300"
                data-testid="display-status-badge"
              >
                {copy.connecting}
              </span>
            )}

            <span className="text-xs text-slate-400 tabular-nums">
              {lastUpdatedAt
                ? `${copy.lastUpdated}: ${formatIstTime(lastUpdatedAt)}`
                : copy.waitingForSnapshot}
            </span>

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="min-h-[44px] rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800"
            >
              {isFullscreen ? copy.exitFullscreen : copy.fullscreen}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-6 sm:px-8 sm:py-8">
        <p
          className="mb-6 text-center text-sm font-medium text-teal-200 sm:text-base"
          data-testid="display-instruction"
        >
          {copy.instruction}
        </p>

        {connectionStatus === 'reconnecting' ? (
          <div
            className="mb-6 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200"
            role="status"
          >
            {copy.staleBanner}
          </div>
        ) : null}

        {connectionStatus === 'error' ? (
          <div
            className="mx-auto max-w-md rounded-2xl border border-rose-500/40 bg-slate-900 p-8 text-center"
            role="alert"
          >
            <p className="text-lg font-semibold text-white">
              {copy.serviceUnavailable}
            </p>
            <p className="mt-2 text-sm text-slate-400">
              {copy.serviceUnavailableHint}
            </p>
            <button
              type="button"
              onClick={refreshNow}
              className="mt-5 min-h-[44px] rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-500"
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
                className="h-80 animate-pulse rounded-2xl border border-slate-800 bg-slate-900"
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
                  className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-lg sm:p-8"
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                    <h2 className="text-2xl font-semibold text-white sm:text-3xl">
                      {displayDoctorName}
                    </h2>
                    <span className="rounded-full bg-teal-500/15 px-3 py-1 text-xs font-semibold tracking-wider text-teal-300 uppercase">
                      {copy.doctor}
                    </span>
                  </div>

                  <div
                    key={`${panel.doctor_label}-${highlightKey}`}
                    className={`my-8 rounded-xl py-2 text-center ${
                      highlightKey > 0 ? 'token-change-highlight' : ''
                    }`}
                  >
                    <p className="text-xs font-semibold tracking-widest text-slate-400 uppercase sm:text-sm">
                      {copy.nowServing}
                    </p>
                    {panel.current_token !== null ? (
                      <p
                        className="mt-3 font-bold tracking-tight text-teal-400 tabular-nums"
                        style={{
                          fontSize: 'clamp(3.75rem, 8vw, 6.5rem)',
                          lineHeight: 1,
                        }}
                        data-testid={`current-token-${panel.doctor_label}`}
                      >
                        {formatTokenNumber(panel.current_token)}
                      </p>
                    ) : (
                      <div className="mt-4 space-y-2">
                        <p className="text-4xl font-bold text-slate-600 sm:text-5xl">
                          &mdash;
                        </p>
                        <p className="text-sm text-slate-400">
                          {copy.noPatientServing}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-slate-800 pt-5">
                    <p className="text-xs font-semibold tracking-widest text-slate-400 uppercase">
                      {copy.nextWaiting}
                    </p>
                    {panel.next_tokens.length === 0 ? (
                      <p className="mt-3 text-sm text-slate-400">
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
                              className={`flex min-h-[60px] items-center justify-center rounded-xl border text-2xl font-bold tabular-nums sm:text-3xl ${
                                tok !== undefined
                                  ? 'border-teal-500/30 bg-slate-800 text-white'
                                  : 'border-slate-800 bg-slate-950/60 text-slate-600'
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
