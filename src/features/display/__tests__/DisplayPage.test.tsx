import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as displayApi from '../displayApi';
import { DisplayPage } from '../DisplayPage';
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

describe('DisplayPage & usePublicQueue', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('renders empty queue states cleanly when current_token is null and next_tokens is empty', async () => {
    vi.spyOn(displayApi, 'fetchPublicQueue').mockResolvedValue([
      { doctor_label: 'Doctor 1', current_token: null, next_tokens: [] },
      { doctor_label: 'Doctor 2', current_token: null, next_tokens: [] },
    ]);

    render(<DisplayPage />);

    await waitFor(() => {
      expect(screen.getByTestId('display-status-badge')).toHaveTextContent(
        'LIVE',
      );
    });

    expect(
      screen.getAllByText('No patient currently serving'),
    ).toHaveLength(2);
    expect(screen.getAllByText('No patients waiting')).toHaveLength(2);
  });

  it('renders current token and up to three next waiting tokens', async () => {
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

    const nextD1 = screen.getByTestId('next-tokens-Doctor 1');
    expect(nextD1).toHaveTextContent('008');
    expect(nextD1).toHaveTextContent('009');
    expect(nextD1).toHaveTextContent('010');
  });

  it('transitions to reconnecting on poll failure while retaining snapshot and recovers to live', async () => {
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

    // Second poll fails -> reconnecting, retains count=1
    await act(async () => {
      vi.advanceTimersByTime(1000);
      await Promise.resolve();
    });
    expect(screen.getByTestId('status')).toHaveTextContent('reconnecting');
    expect(screen.getByTestId('count')).toHaveTextContent('1');

    // Third poll recovers -> live
    await act(async () => {
      vi.advanceTimersByTime(1000);
      await Promise.resolve();
    });
    expect(screen.getByTestId('status')).toHaveTextContent('live');
    expect(spy).toHaveBeenCalledTimes(3);
  });
});

