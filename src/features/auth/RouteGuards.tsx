import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { UserRole } from '../../types/queue';
import { useAuth } from './AuthContext';
import {
  AccessDeniedView,
  AuthErrorView,
  AuthLoadingView,
} from './AuthStateViews';

interface RequireRoleProps {
  allowedRole: UserRole;
  children: ReactNode;
}

export function RequireRole({ allowedRole, children }: RequireRoleProps) {
  const { status, profile, doctor } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return <AuthLoadingView />;
  }

  if (status === 'unauthenticated') {
    return (
      <Navigate to="/login" replace state={{ from: location.pathname }} />
    );
  }

  if (status === 'error') {
    return <AuthErrorView />;
  }

  if (status === 'unauthorized' || !profile) {
    return <AccessDeniedView />;
  }

  if (profile.role !== allowedRole) {
    const homePath = profile.role === 'desk' ? '/desk' : '/doctor';
    return <Navigate to={homePath} replace />;
  }

  if (allowedRole === 'doctor' && (!doctor || !doctor.active)) {
    return <AccessDeniedView />;
  }

  return <>{children}</>;
}

interface PublicOnlyLoginRouteProps {
  children: ReactNode;
}

export function PublicOnlyLoginRoute({ children }: PublicOnlyLoginRouteProps) {
  const { status, profile } = useAuth();

  if (status === 'loading') {
    return <AuthLoadingView />;
  }

  if (status === 'error') {
    return <AuthErrorView />;
  }

  if (status === 'unauthorized') {
    return <AccessDeniedView />;
  }

  if (status === 'authenticated' && profile) {
    const target = profile.role === 'desk' ? '/desk' : '/doctor';
    return <Navigate to={target} replace />;
  }

  return <>{children}</>;
}

