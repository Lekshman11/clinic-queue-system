import type { Session, User } from '@supabase/supabase-js';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { AuthContext } from './AuthContext';
import type {
  AuthStatus,
  DoctorSummary,
  SignInResult,
  StaffProfile,
} from './authTypes';

interface AuthProviderProps {
  children: ReactNode;
}

interface AuthSnapshot {
  status: AuthStatus;
  session: Session | null;
  profile: StaffProfile | null;
  doctor: DoctorSummary | null;
  errorMessage: string | null;
}

function normalizeRole(value: unknown): value is StaffProfile['role'] {
  return value === 'desk' || value === 'doctor';
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [snapshot, setSnapshot] = useState<AuthSnapshot>({
    status: isSupabaseConfigured ? 'loading' : 'unauthenticated',
    session: null,
    profile: null,
    doctor: null,
    errorMessage: null,
  });

  // Monotonic counter prevents stale async profile responses from overwriting newer state
  const requestSeqRef = useRef<number>(0);
  const mountedRef = useRef<boolean>(true);

  const resolveSession = useCallback(async (nextSession: Session | null) => {
    const currentSeq = ++requestSeqRef.current;

    if (!supabase || !nextSession?.user?.id) {
      if (!mountedRef.current || requestSeqRef.current !== currentSeq) return;
      setSnapshot({
        status: 'unauthenticated',
        session: null,
        profile: null,
        doctor: null,
        errorMessage: null,
      });
      return;
    }

    const client = supabase;
    const uid = nextSession.user.id;

    setSnapshot((prev) => ({
      ...prev,
      status: 'loading',
      session: nextSession,
      errorMessage: null,
    }));

    const { data: profileRow, error: profileError } = await client
      .from('profiles')
      .select('id, role, doctor_id')
      .eq('id', uid)
      .maybeSingle();

    if (!mountedRef.current || requestSeqRef.current !== currentSeq) return;

    if (profileError) {
      setSnapshot({
        status: 'error',
        session: nextSession,
        profile: null,
        doctor: null,
        errorMessage:
          'Unable to verify your staff profile. Please retry or sign out.',
      });
      return;
    }

    if (!profileRow || !normalizeRole(profileRow.role)) {
      setSnapshot({
        status: 'unauthorized',
        session: nextSession,
        profile: null,
        doctor: null,
        errorMessage: null,
      });
      return;
    }

    const resolvedProfile: StaffProfile = {
      id: profileRow.id,
      role: profileRow.role,
      doctor_id: profileRow.doctor_id,
    };

    if (resolvedProfile.role === 'desk') {
      if (resolvedProfile.doctor_id !== null) {
        setSnapshot({
          status: 'unauthorized',
          session: nextSession,
          profile: null,
          doctor: null,
          errorMessage: null,
        });
        return;
      }

      setSnapshot({
        status: 'authenticated',
        session: nextSession,
        profile: resolvedProfile,
        doctor: null,
        errorMessage: null,
      });
      return;
    }

    // Doctor role requires a valid, active doctor record
    if (!resolvedProfile.doctor_id) {
      setSnapshot({
        status: 'unauthorized',
        session: nextSession,
        profile: null,
        doctor: null,
        errorMessage: null,
      });
      return;
    }

    const { data: doctorRow, error: doctorError } = await client
      .from('doctors')
      .select('id, display_label, active')
      .eq('id', resolvedProfile.doctor_id)
      .eq('active', true)
      .maybeSingle();

    if (!mountedRef.current || requestSeqRef.current !== currentSeq) return;

    if (doctorError) {
      setSnapshot({
        status: 'error',
        session: nextSession,
        profile: null,
        doctor: null,
        errorMessage:
          'Unable to verify your doctor assignment. Please retry or sign out.',
      });
      return;
    }

    if (!doctorRow || !doctorRow.active) {
      setSnapshot({
        status: 'unauthorized',
        session: nextSession,
        profile: null,
        doctor: null,
        errorMessage: null,
      });
      return;
    }

    setSnapshot({
      status: 'authenticated',
      session: nextSession,
      profile: resolvedProfile,
      doctor: {
        id: doctorRow.id,
        display_label: doctorRow.display_label,
        active: doctorRow.active,
      },
      errorMessage: null,
    });
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    if (!supabase) return;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mountedRef.current) return;
        if (error) {
          void resolveSession(null);
          return;
        }
        void resolveSession(data.session ?? null);
      })
      .catch(() => {
        if (!mountedRef.current) return;
        void resolveSession(null);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      // Defer outside the auth callback to avoid Supabase auth lock re-entrancy
      Promise.resolve().then(() => {
        if (!mountedRef.current) return;
        void resolveSession(nextSession ?? null);
      });
    });

    return () => {
      mountedRef.current = false;
      subscription.unsubscribe();
    };
  }, [resolveSession]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<SignInResult> => {
      if (!supabase) {
        return {
          ok: false,
          error: 'Authentication service is not configured.',
        };
      }

      const trimmedEmail = email.trim();
      if (!trimmedEmail || !password) {
        return {
          ok: false,
          error: 'Please enter both email and password.',
        };
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        return {
          ok: false,
          error: 'Invalid email or password.',
        };
      }

      return { ok: true };
    },
    [],
  );

  const signOut = useCallback(async (): Promise<void> => {
    requestSeqRef.current += 1;
    setSnapshot({
      status: 'unauthenticated',
      session: null,
      profile: null,
      doctor: null,
      errorMessage: null,
    });

    if (supabase) {
      await supabase.auth.signOut();
    }
  }, []);

  const retryProfile = useCallback(() => {
    void resolveSession(snapshot.session);
  }, [resolveSession, snapshot.session]);

  const user: User | null = snapshot.session?.user ?? null;

  const value = useMemo(
    () => ({
      status: snapshot.status,
      user,
      profile: snapshot.profile,
      doctor: snapshot.doctor,
      errorMessage: snapshot.errorMessage,
      isConfigured: isSupabaseConfigured,
      signIn,
      signOut,
      retryProfile,
    }),
    [
      snapshot.status,
      user,
      snapshot.profile,
      snapshot.doctor,
      snapshot.errorMessage,
      signIn,
      signOut,
      retryProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
