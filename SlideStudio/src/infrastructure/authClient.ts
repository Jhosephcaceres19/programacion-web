const API_URL = import.meta.env.VITE_API_URL;

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!API_URL) throw new Error('VITE_API_URL no está configurada.');
  const response = await fetch(`${API_URL}/auth${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  const data = await response.json().catch(() => null) as
    | { message?: string; [key: string]: unknown }
    | null;
  if (!response.ok) {
    throw new Error(data?.message ?? `Error HTTP ${response.status}`);
  }
  return data as T;
}

export interface AuthSession {
  token: string;
  user: { id: string; email: string };
}

export function getAuthStatus(): Promise<{ success: boolean; needsSetup: boolean }> {
  return request('/status');
}

export function signIn(email: string, password: string): Promise<AuthSession> {
  return request('/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function createAccount(email: string, password: string): Promise<AuthSession> {
  return request('/register', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function validateSession(token: string): Promise<{ success: boolean }> {
  return request('/me', { headers: { Authorization: `Bearer ${token}` } });
}
