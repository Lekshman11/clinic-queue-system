import { useState } from 'react';
import { formatIstTime, formatTokenNumber } from '../../lib/time';
import { usePublicQueue } from './usePublicQueue';

export function DisplayPage() {
  const { panels, connectionStatus, lastUpdatedAt, refreshNow } =
    usePublicQueue();
  const [isFullscreen, setIsFullscreen] = useState(false);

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
      // Safe fallback when browser blocks fullscreen
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-white">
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
                ClinicFlow Waiting Room
              </h1>
              <p className="text-xs text-slate-400">
                Number-only live queue display · Asia/Kolkata (IST)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {connectionStatus === 'live' ? (
              <span
                className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300"
                data-testid="display-status-badge"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                LIVE
              </span>
            ) : connectionStatus === 'reconnecting' ? (
              <span
                className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300"
                data-testid="display-status-badge"
                role="status"
              >
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                RECONNECTING · STALE
              </span>
            ) : connectionStatus === 'error' ? (
              <span
                className="inline-flex items-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300"
                data-testid="display-status-badge"
                role="alert"
              >
                OFFLINE
              </span>
            ) : (
              <span
                className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-300"
                data-testid="display-status-badge"
              >
                CONNECTING...
              </span>
            )}

            <span className="text-xs text-slate-400 tabular-nums">
              {lastUpdatedAt
                ? `Updated ${formatIstTime(lastUpdatedAt)}`
                : 'Waiting for snapshot'}
            </span>

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="min-h-[44px] rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800"
            >
              {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-6 sm:px-8 sm:py-10">
        {connectionStatus === 'reconnecting' ? (
          <div
            className="mb-6 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200"
            role="status"
          >
            Connection interrupted. Showing last confirmed queue numbers while
            reconnecting...
          </div>
        ) : null}

        {connectionStatus === 'error' ? (
          <div
            className="mx-auto max-w-md rounded-2xl border border-rose-500/40 bg-slate-900 p-8 text-center"
            role="alert"
          >
            <p className="text-lg font-semibold text-white">
              Unable to reach queue display service
            </p>
            <p className="mt-2 text-sm text-slate-400">
              Please check network connectivity or retry.
            </p>
            <button
              type="button"
              onClick={refreshNow}
              className="mt-5 min-h-[44px] rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-500"
            >
              Retry Now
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
            {panels.map((panel) => (
              <section
                key={panel.doctor_label}
                aria-label={panel.doctor_label}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-lg sm:p-8"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <h2 className="text-2xl font-semibold text-white sm:text-3xl">
                    {panel.doctor_label}
                  </h2>
                  <span className="rounded-full bg-teal-500/15 px-3 py-1 text-xs font-semibold tracking-wider text-teal-300 uppercase">
                    Consultation
                  </span>
                </div>

                <div className="my-8 text-center">
                  <p className="text-xs font-semibold tracking-widest text-slate-400 uppercase sm:text-sm">
                    Now Serving
                  </p>
                  {panel.current_token !== null ? (
                    <p
                      className="mt-3 font-bold tracking-tight text-teal-400 tabular-nums"
                      style={{ fontSize: 'clamp(3.75rem, 8vw, 6.5rem)', lineHeight: 1 }}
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
                        No patient currently serving
                      </p>
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-800 pt-5">
                  <p className="text-xs font-semibold tracking-widest text-slate-400 uppercase">
                    Next Waiting
                  </p>
                  {panel.next_tokens.length === 0 ? (
                    <p className="mt-3 text-sm text-slate-400">
                      No patients waiting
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
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

