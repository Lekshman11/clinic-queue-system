import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../features/auth/AuthProvider';
import { LoginPage } from '../features/auth/LoginPage';
import {
  PublicOnlyLoginRoute,
  RequireRole,
} from '../features/auth/RouteGuards';
import { DeskDashboardShell } from '../features/desk/DeskDashboardShell';
import { DisplayPlaceholderPage } from '../features/display/DisplayPlaceholderPage';
import { DoctorDashboardShell } from '../features/doctor/DoctorDashboardShell';
import { LandingPage } from '../features/landing/LandingPage';
import { NotFoundPage } from '../features/not-found/NotFoundPage';
import { AppLayout } from './AppLayout';
import { StaffLayout } from './StaffLayout';

export function AppRouter() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/display" element={<DisplayPlaceholderPage />} />
            <Route
              path="/login"
              element={
                <PublicOnlyLoginRoute>
                  <LoginPage />
                </PublicOnlyLoginRoute>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          <Route
            element={
              <RequireRole allowedRole="desk">
                <StaffLayout />
              </RequireRole>
            }
          >
            <Route path="/desk" element={<DeskDashboardShell />} />
          </Route>

          <Route
            element={
              <RequireRole allowedRole="doctor">
                <StaffLayout />
              </RequireRole>
            }
          >
            <Route path="/doctor" element={<DoctorDashboardShell />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
