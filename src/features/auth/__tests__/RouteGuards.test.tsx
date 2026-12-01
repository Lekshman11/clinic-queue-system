import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../AuthContext';
import type { AuthContextValue } from '../authTypes';
import { LoginPage } from '../LoginPage';
import { PublicOnlyLoginRoute, RequireRole } from '../RouteGuards';

function makeAuthValue(
  overrides: Partial<AuthContextValue> = {},
): AuthContextValue {
  return {
    status: 'unauthenticated',
    user: null,
    profile: null,
    doctor: null,
    errorMessage: null,
    isConfigured: true,
    signIn: vi.fn(async () => ({ ok: true })),
    signOut: vi.fn(async () => {}),
    retryProfile: vi.fn(),
    ...overrides,
  };
}

function renderWithAuth(
  initialPath: string,
  authValue: AuthContextValue,
) {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicOnlyLoginRoute>
                <LoginPage />
              </PublicOnlyLoginRoute>
            }
          />
          <Route
            path="/desk"
            element={
              <RequireRole allowedRole="desk">
                <div>Desk Protected Content</div>
              </RequireRole>
            }
          />
          <Route
            path="/doctor"
            element={
              <RequireRole allowedRole="doctor">
                <div>Doctor Protected Content</div>
              </RequireRole>
            }
          />
          <Route path="/display" element={<div>Public Display Page</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('RouteGuards & LoginPage', () => {
  it('shows loading state without flashing protected content while auth is resolving', () => {
    renderWithAuth('/desk', makeAuthValue({ status: 'loading' }));
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByText('Desk Protected Content')).not.toBeInTheDocument();
  });

  it('redirects unauthenticated users from /desk and /doctor to /login', () => {
    renderWithAuth('/desk', makeAuthValue({ status: 'unauthenticated' }));
    expect(screen.getByRole('heading', { name: 'Staff Sign-in' })).toBeInTheDocument();
    expect(screen.queryByText('Desk Protected Content')).not.toBeInTheDocument();
  });

  it('renders Access Denied for unprofiled authenticated users', () => {
    renderWithAuth('/desk', makeAuthValue({ status: 'unauthorized' }));
    expect(
      screen.getByRole('heading', { name: 'Staff profile not authorized' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Desk Protected Content')).not.toBeInTheDocument();
  });

  it('renders safe retry/sign-out error state when profile lookup fails', () => {
    const retryProfile = vi.fn();
    renderWithAuth(
      '/desk',
      makeAuthValue({
        status: 'error',
        errorMessage: 'Unable to verify your staff profile.',
        retryProfile,
      }),
    );
    expect(
      screen.getByRole('heading', { name: 'Unable to verify staff access' }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry verification' }));
    expect(retryProfile).toHaveBeenCalledTimes(1);
  });

  it('redirects desk user away from /doctor to /desk', () => {
    renderWithAuth(
      '/doctor',
      makeAuthValue({
        status: 'authenticated',
        profile: { id: 'u1', role: 'desk', doctor_id: null },
      }),
    );
    expect(screen.getByText('Desk Protected Content')).toBeInTheDocument();
    expect(screen.queryByText('Doctor Protected Content')).not.toBeInTheDocument();
  });

  it('redirects doctor user away from /desk to /doctor', () => {
    renderWithAuth(
      '/desk',
      makeAuthValue({
        status: 'authenticated',
        profile: { id: 'u2', role: 'doctor', doctor_id: 'd1' },
        doctor: { id: 'd1', display_label: 'Doctor 1', active: true },
      }),
    );
    expect(screen.getByText('Doctor Protected Content')).toBeInTheDocument();
    expect(screen.queryByText('Desk Protected Content')).not.toBeInTheDocument();
  });

  it('denies doctor access when assigned doctor record is inactive', () => {
    renderWithAuth(
      '/doctor',
      makeAuthValue({
        status: 'authenticated',
        profile: { id: 'u2', role: 'doctor', doctor_id: 'd1' },
        doctor: { id: 'd1', display_label: 'Doctor 1', active: false },
      }),
    );
    expect(
      screen.getByRole('heading', { name: 'Staff profile not authorized' }),
    ).toBeInTheDocument();
  });

  it('redirects already authenticated desk staff visiting /login to /desk', () => {
    renderWithAuth(
      '/login',
      makeAuthValue({
        status: 'authenticated',
        profile: { id: 'u1', role: 'desk', doctor_id: null },
      }),
    );
    expect(screen.getByText('Desk Protected Content')).toBeInTheDocument();
  });

  it('supports password show/hide toggle and surfaces generic auth error', async () => {
    const signIn = vi.fn(async () => ({
      ok: false,
      error: 'Invalid email or password.',
    }));
    renderWithAuth('/login', makeAuthValue({ signIn }));

    const passwordInput = screen.getByLabelText('Password');
    expect(passwordInput).toHaveAttribute('type', 'password');

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'desk1@example.com' },
    });
    fireEvent.change(passwordInput, { target: { value: 'wrong-pass' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Invalid email or password.',
      );
    });
  });
});

