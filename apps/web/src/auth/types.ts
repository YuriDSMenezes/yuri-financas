/** The authenticated session the UI needs: the user id and a bearer token. */
export interface AuthSession {
  userId: string;
  token: string;
}

/**
 * Auth backend contract. The default implementation wraps Supabase Auth; tests
 * inject a fake. Keeps React components independent of supabase-js.
 */
export interface AuthClient {
  getSession(): Promise<AuthSession | null>;
  signIn(email: string, password: string): Promise<AuthSession>;
  signOut(): Promise<void>;
  /** Subscribe to session changes; returns an unsubscribe function. */
  onAuthChange(callback: (session: AuthSession | null) => void): () => void;
}
