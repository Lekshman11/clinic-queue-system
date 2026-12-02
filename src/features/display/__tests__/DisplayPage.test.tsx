import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as displayApi from '../displayApi';
import { DisplayPage } from '../DisplayPage';
import {
  DISPLAY_LANG_STORAGE_KEY,
  translateDoctorLabel,
} from '../displayTranslations';
import { usePublicQueue } from '../usePublicQueue';

function HookHarness({ intervalMs }: { intervalMs: number }) {
  const { panels, connectionStatus } = usePublicQueue(intervalMs);
  return (
    <div>
      <span data-testid="status">{connectionStatus}</span>
      <span data-testid="count">{panels.length}</span>
    </div>
  );
}

describe('DisplayPage, translations & usePublicQueue', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.documentElement.lang = 'en';
  });

  it('renders empty queue states cleanly in English and Tamil', async () => {
    vi.spyOn(displayApi, 'fetchPublicQueue').mockResolvedValue([
      { doctor_label: 'Doctor 1', current_token: null, next_tokens: [] },
      { doctor_label: 'Doctor 2', current_token: null, next_tokens: [] },
    ]);

    render(<DisplayPage />);

    await waitFor(() => {
      expect(screen.getByTestId('display-status-badge')).toHaveTextContent(
        'Live',
      );
    });

    expect(
      screen.getAllByText('No patient currently serving'),
    ).toHaveLength(2);
    expect(screen.getAllByText('No patients waiting')).toHaveLength(2);

    // Switch to Tamil
    fireEvent.click(screen.getByRole('button', { name: 'தமிழ்' }));
    expect(document.documentElement.lang).toBe('ta');
    expect(window.localStorage.getItem(DISPLAY_LANG_STORAGE_KEY)).toBe('ta');

    expect(screen.getByTestId('display-status-badge')).toHaveTextContent(
      'நேரலை',
    );
    expect(
      screen.getByRole('heading', { name: 'மருத்துவர் 1' }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText('தற்போது நோயாளி யாரும் அழைக்கப்படவில்லை'),
    ).toHaveLength(2);
    expect(
      screen.getAllByText('காத்திருப்பில் நோயாளிகள் இல்லை'),
    ).toHaveLength(2);
  });

  it('keeps numeric tokens unchanged across English and Tamil switches', async () => {
    vi.spyOn(displayApi, 'fetchPublicQueue').mockResolvedValue([
      {
        doctor_label: 'Doctor 1',
        current_token: 7,
        next_tokens: [8, 9, 10],
      },
      {
        doctor_label: 'Doctor 2',
        current_token: null,
        next_tokens: [11],
      },
    ]);

    render(<DisplayPage />);

    await waitFor(() => {
      expect(screen.getByTestId('current-token-Doctor 1')).toHaveTextContent(
        '007',
      );
    });

    fireEvent.click(screen.getByRole('button', { name: 'தமிழ்' }));
    expect(screen.getByTestId('current-token-Doctor 1')).toHaveTextContent(
      '007',
    );
    const nextD1 = screen.getByTestId('next-tokens-Doctor 1');
    expect(nextD1).toHaveTextContent('008');
    expect(nextD1).toHaveTextContent('009');
    expect(nextD1).toHaveTextContent('010');

    expect(translateDoctorLabel('Doctor 1', 'ta')).toBe('மருத்துவர் 1');
    expect(translateDoctorLabel('Doctor 2', 'ta')).toBe('மருத்துவர் 2');
  });

  it('translates connection states (reconnecting/offline) and recovers to live', async () => {
    vi.useFakeTimers();
    const spy = vi
      .spyOn(displayApi, 'fetchPublicQueue')
      .mockResolvedValueOnce([
        { doctor_label: 'Doctor 1', current_token: 5, next_tokens: [] },
      ])
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce([
        { doctor_label: 'Doctor 1', current_token: 6, next_tokens: [] },
      ]);

    render(<HookHarness intervalMs={1000} />);

    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByTestId('status')).toHaveTextContent('live');
    expect(screen.getByTestId('count')).toHaveTextContent('1');

    await act(async () => {
      vi.advanceTimersByTime(1000);
      await Promise.resolve();
    });
    expect(screen.getByTestId('status')).toHaveTextContent('reconnecting');
    expect(screen.getByTestId('count')).toHaveTextContent('1');

    await act(async () => {
      vi.advanceTimersByTime(1000);
      await Promise.resolve();
    });
    expect(screen.getByTestId('status')).toHaveTextContent('live');
    expect(spy).toHaveBeenCalledTimes(3);
  });
});

describe('DisplayPage speech synthesis controls', () => {
  it('shows unavailable notice when SpeechSynthesis is unsupported', async () => {
    vi.spyOn(displayApi, 'fetchPublicQueue').mockResolvedValue([
      { doctor_label: 'Doctor 1', current_token: null, next_tokens: [] },
    ]);

    render(<DisplayPage />);
    await waitFor(() => {
      expect(screen.getByTestId('sound-toggle-btn')).toBeDisabled();
    });
    expect(
      screen.getByText(
        'Voice announcements are not supported in this browser.',
      ),
    ).toBeInTheDocument();
  });

  it('shows Tamil voice unavailable notice when Tamil is active without a Tamil voice, and cancels speech on mute', async () => {
    const cancel = vi.fn();
    const speak = vi.fn();
    const getVoices = vi.fn(() => [
      { name: 'English India', lang: 'en-IN', localService: true },
    ]);

    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        cancel,
        speak,
        getVoices,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    });
    (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance =
      class MockUtterance {
        text: string;
        lang = '';
        voice: unknown = null;
        onend: (() => void) | null = null;
        onerror: (() => void) | null = null;
        constructor(text: string) {
          this.text = text;
        }
      };

    vi.spyOn(displayApi, 'fetchPublicQueue').mockResolvedValue([
      { doctor_label: 'Doctor 1', current_token: 1, next_tokens: [] },
    ]);

    render(<DisplayPage />);
    await waitFor(() => {
      expect(screen.getByTestId('sound-toggle-btn')).toBeEnabled();
    });

    fireEvent.click(screen.getByTestId('sound-toggle-btn'));
    expect(screen.getByTestId('sound-toggle-btn')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.queryByRole('button', { name: 'Test Sound' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'தமிழ்' }));
    expect(screen.getByTestId('tamil-voice-notice')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'ஒலி சோதனை' })).toBeNull();

    fireEvent.click(screen.getByTestId('sound-toggle-btn'));
    expect(cancel).toHaveBeenCalled();

    delete (window as unknown as Record<string, unknown>).speechSynthesis;
  });
});
