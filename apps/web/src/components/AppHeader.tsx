import { NavLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.js";

/** Shared header for authenticated screens: section nav + sign out. */
export function AppHeader() {
  const { signOut } = useAuth();
  return (
    <header className="app-header">
      <nav className="app-nav">
        <NavLink to="/" end>
          Painel
        </NavLink>
        <NavLink to="/add">Lançar</NavLink>
        <NavLink to="/recurring">Recorrentes</NavLink>
        <NavLink to="/investments">Investir</NavLink>
        <NavLink to="/settings">Metas</NavLink>
      </nav>
      <button type="button" onClick={() => void signOut()}>
        Sair
      </button>
    </header>
  );
}
