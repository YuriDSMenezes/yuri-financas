import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "./AuthContext.js";

/** Gates a route: redirects to /login when there is no authenticated session. */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) return <p className="centered">Carregando…</p>;
  if (!session) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
