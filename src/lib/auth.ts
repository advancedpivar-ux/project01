// Admin session management (stored in localStorage for persistence)
const ADMIN_SESSION_KEY = 'admin_session';

export interface AdminSession {
  username: string;
  loginTime: number;
}

export const setAdminSession = (username: string): void => {
  const session: AdminSession = {
    username,
    loginTime: Date.now(),
  };
  localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
};

export const getAdminSession = (): AdminSession | null => {
  const sessionData = localStorage.getItem(ADMIN_SESSION_KEY);
  if (!sessionData) return null;
  
  try {
    return JSON.parse(sessionData) as AdminSession;
  } catch {
    return null;
  }
};

export const clearAdminSession = (): void => {
  localStorage.removeItem(ADMIN_SESSION_KEY);
};

export const isAdminAuthenticated = (): boolean => {
  return getAdminSession() !== null;
};
