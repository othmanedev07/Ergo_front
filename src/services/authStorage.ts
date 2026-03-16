export const AUTH_TOKEN_KEY = "auth_token";
export const AUTH_TOKEN_TYPE_KEY = "auth_token_type";
export const AUTH_EXPIRES_AT_KEY = "auth_expires_at";
export const AUTH_USER_KEY = "auth_user";

export type AuthUser = Record<string, unknown>;

export interface LoginResponse {
  message?: string;
  user?: AuthUser;
  token: string;
  token_type?: string;
  expires_in?: number;
}

const safeJsonParse = <T>(value: string): T | null => {
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
};

export const getAuthToken = (): string | null =>
  localStorage.getItem(AUTH_TOKEN_KEY);
export const getAuthTokenType = (): string =>
  localStorage.getItem(AUTH_TOKEN_TYPE_KEY) || "Bearer";
export const getAuthExpiresAt = (): number | null => {
  const raw = localStorage.getItem(AUTH_EXPIRES_AT_KEY);
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};
export const getAuthUser = (): AuthUser | null => {
  const raw = localStorage.getItem(AUTH_USER_KEY);
  if (!raw) return null;
  return safeJsonParse<AuthUser>(raw);
};

export const clearAuthSession = (): void => {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_TOKEN_TYPE_KEY);
  localStorage.removeItem(AUTH_EXPIRES_AT_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
  window.dispatchEvent(new Event("auth:changed"));
};

export const setAuthSession = (payload: LoginResponse): void => {
  const token = payload?.token;
  if (!token) throw new Error("Login response missing token");

  localStorage.setItem(AUTH_TOKEN_KEY, token);
  localStorage.setItem(AUTH_TOKEN_TYPE_KEY, payload?.token_type || "Bearer");

  if (payload?.user) {
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(payload.user));
  } else {
    localStorage.removeItem(AUTH_USER_KEY);
  }

  const expiresIn = Number(payload?.expires_in);
  if (Number.isFinite(expiresIn) && expiresIn > 0) {
    localStorage.setItem(
      AUTH_EXPIRES_AT_KEY,
      String(Date.now() + expiresIn * 1000)
    );
  } else {
    localStorage.removeItem(AUTH_EXPIRES_AT_KEY);
  }

  window.dispatchEvent(new Event("auth:changed"));
};

export const isAuthenticated = (): boolean => {
  const token = getAuthToken();
  if (!token) return false;

  const expiresAt = getAuthExpiresAt();
  if (expiresAt && Date.now() >= expiresAt) {
    clearAuthSession();
    return false;
  }

  return true;
};
