import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../features/auth/AuthProvider';
import { LoginPage } from '../features/auth/LoginPage';
import {
  PublicOnlyLoginRoute,
  RequireRole,
} from '../features/auth/RouteGuards';
import { DeskDashboardPage } from '../features/desk/DeskDashboardPage';
import { DisplayPage } from '../features/display/DisplayPage';
import { DoctorDashboardPage } from '../features/doctor/DoctorDashboardPage';
import { LandingPage } from '../features/landing/LandingPage';
import { NotFoundPage } from '../features/not-found/NotFoundPage';
import { AppLayout } from './AppLayout';
import { StaffLayout } from './StaffLayout';

export function AppRouter() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/display" element={<DisplayPage />} />
          <Route element={<AppLayout />}>
            <Route path="/" element={<LandingPage />} />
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
            <Route path="/desk" element={<DeskDashboardPage />} />
          </Route>

          <Route
            element={
              <RequireRole allowedRole="doctor">
                <StaffLayout />
              </RequireRole>
            }
          >
            <Route path="/doctor" element={<DoctorDashboardPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
