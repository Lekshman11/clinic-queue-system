import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import * as deskApi from '../deskApi';
import { PatientRegistrationForm } from '../PatientRegistrationForm';

describe('PatientRegistrationForm idempotent retry', () => {
  it('preserves the exact requestId and payload on uncertain outcome retry', async () => {
    const spy = vi
      .spyOn(deskApi, 'registerVisitRpc')
      .mockRejectedValueOnce(
        new deskApi.RegisterVisitError('Network error while registering', {
          isUncertainOutcome: true,
        }),
      )
      .mockResolvedValueOnce({
        visit_id: 'v-123',
        token_no: 23,
        registered_at: '2026-12-01T16:45:00Z',
        doctor_id: 'doc-1',
        status: 'waiting',
      });

    const onRegistered = vi.fn();

    render(
      <PatientRegistrationForm
        doctors={[
          { id: 'doc-1', display_label: 'Doctor 1', active: true },
          { id: 'doc-2', display_label: 'Doctor 2', active: true },
        ]}
        doctorsLoading={false}
        onRegistered={onRegistered}
      />,
    );

    fireEvent.change(screen.getByLabelText('Patient Name'), {
      target: { value: '  Synthetic Retry  ' },
    });
    fireEvent.change(screen.getByLabelText('Age (Years)'), {
      target: { value: '34' },
    });
    fireEvent.change(screen.getByLabelText('Mobile Number'), {
      target: { value: '9876543210' },
    });
    fireEvent.change(screen.getByLabelText('Assigned Doctor'), {
      target: { value: 'doc-1' },
    });

    fireEvent.click(
      screen.getByRole('button', { name: 'Register & Issue Token' }),
    );

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Retry Same Registration' }),
      ).toBeInTheDocument();
    });

    const firstCallArgs = spy.mock.calls[0][0];
    expect(firstCallArgs.patientName).toBe('Synthetic Retry');
    expect(firstCallArgs.requestId).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: 'Retry Same Registration' }),
    );

    await waitFor(() => {
      expect(onRegistered).toHaveBeenCalledTimes(1);
    });

    const secondCallArgs = spy.mock.calls[1][0];
    expect(secondCallArgs.requestId).toBe(firstCallArgs.requestId);
    expect(secondCallArgs.patientName).toBe(firstCallArgs.patientName);
    expect(secondCallArgs.age).toBe(firstCallArgs.age);
    expect(secondCallArgs.mobile).toBe(firstCallArgs.mobile);
    expect(secondCallArgs.doctorId).toBe(firstCallArgs.doctorId);

    spy.mockRestore();
  });
});

