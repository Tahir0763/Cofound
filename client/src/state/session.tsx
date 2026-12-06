import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, ApiError, sessionEvents, tokenStore } from '../lib/api';
import type { Health, Settings, User } from '../lib/types';

type Phase = 'checking' | 'ready' | 'error';
interface Steps { db: boolean | null; ai: boolean | null; plans: number | null }

interface Session {
  phase: Phase;
  steps: Steps;
  error: string | null;
  health: Health | null;
  user: User | null;
  settings: Settings;
  expired: ApiError | null;
  retry: () => void;
  setUser: (u: User, token: string) => void;
  updateSettings: (s: Partial<Settings>) => Promise<void>;
  signOut: () => Promise<void>;
  dismissExpired: () => void;
  refreshCount: () => Promise<void>;
}

const DEFAULT_SETTINGS: Settings = { consentEveryPlan: true, reducedMotion: false, notifications: false, onboardingDone: false };
const Ctx = createContext<Session>(null as unknown as Session);
export const useSession = () => useContext(Ctx);

/** Splash (S-01) logic: database reachable, AI service status, session restored, saved plans counted. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>('checking');
  const [steps, setSteps] = useState<Steps>({ db: null, ai: null, plans: null });
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<Health | null>(null);
  const [user, setUserState] = useState<User | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [expired, setExpired] = useState<ApiError | null>(null);
  const [attempt, setAttempt] = useState(0);

  const newGuest = async () => {
    const g = await api.post<{ token: string; user: User }>('/auth/guest');
    tokenStore.set(g.token);
    return g.user;
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setPhase('checking');
      setError(null);
      setSteps({ db: null, ai: null, plans: null });
      try {
        const h = await api.get<Health>('/health');
        if (cancelled) return;
        setHealth(h);
        setSteps((s) => ({ ...s, db: h.db, ai: true }));
        if (!h.db) throw new ApiError(503, 'DB', 'Couldn’t open your saved plans. Try again.');

        let u: User;
        if (!tokenStore.get()) u = await newGuest();
        else {
          try {
            u = (await api.get<{ user: User }>('/auth/me')).user;
          } catch (e) {
            if (e instanceof ApiError && e.status === 401) u = await newGuest();
            else throw e;
          }
        }
        const st = await api.get<{ settings: Settings; data: { plans: number } }>('/me/settings');
        if (cancelled) return;
        setUserState(u);
        setSettings(st.settings);
        setSteps((s) => ({ ...s, plans: st.data.plans }));
        setPhase('ready');
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof ApiError ? e.message : 'Couldn’t start. Try again.');
        setSteps((s) => ({ db: s.db ?? false, ai: s.ai ?? false, plans: s.plans }));
        setPhase('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  // Session expired anywhere in the app → global dialog (App-wide state).
  useEffect(() => {
    const on = (e: Event) => setExpired((e as CustomEvent<ApiError>).detail);
    sessionEvents.addEventListener('expired', on);
    return () => sessionEvents.removeEventListener('expired', on);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', settings.reducedMotion);
  }, [settings.reducedMotion]);

  const setUser = useCallback((u: User, token: string) => {
    tokenStore.set(token);
    setUserState(u);
    setExpired(null);
  }, []);

  const updateSettings = useCallback(
    async (patch: Partial<Settings>) => {
      const next = { ...settings, ...patch };
      setSettings(next);
      const r = await api.put<{ settings: Settings }>('/me/settings', next);
      setSettings(r.settings);
    },
    [settings],
  );

  const signOut = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      /* token may already be invalid */
    }
    tokenStore.set(null);
    const u = await newGuest();
    setUserState(u);
    const st = await api.get<{ settings: Settings }>('/me/settings');
    setSettings({ ...st.settings, onboardingDone: true });
    void api.put('/me/settings', { ...st.settings, onboardingDone: true });
  }, []);

  const refreshCount = useCallback(async () => {
    const st = await api.get<{ data: { plans: number } }>('/me/settings');
    setSteps((s) => ({ ...s, plans: st.data.plans }));
  }, []);

  return (
    <Ctx.Provider
      value={{
        phase,
        steps,
        error,
        health,
        user,
        settings,
        expired,
        retry: () => setAttempt((a) => a + 1),
        setUser,
        updateSettings,
        signOut,
        dismissExpired: () => setExpired(null),
        refreshCount,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
