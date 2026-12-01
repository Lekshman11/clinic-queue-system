import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { LoginPlaceholderPage } from '../features/auth/LoginPlaceholderPage';
import { DeskPlaceholderPage } from '../features/desk/DeskPlaceholderPage';
import { DisplayPlaceholderPage } from '../features/display/DisplayPlaceholderPage';
import { DoctorPlaceholderPage } from '../features/doctor/DoctorPlaceholderPage';
import { LandingPage } from '../features/landing/LandingPage';
import { NotFoundPage } from '../features/not-found/NotFoundPage';
import { AppLayout } from './AppLayout';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPlaceholderPage />} />
          <Route path="/desk" element={<DeskPlaceholderPage />} />
          <Route path="/doctor" element={<DoctorPlaceholderPage />} />
          <Route path="/display" element={<DisplayPlaceholderPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

