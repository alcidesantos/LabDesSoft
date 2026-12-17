// frontend/src/components/Layout.jsx
// Layout com navegação. Mostra links conforme o papel do utilizador.
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Gestão de Catástrofes</h1>
        <nav className="app-nav">
          <NavLink to="/" end>
            Dashboard
          </NavLink>
          <NavLink to="/incidents">Ocorrências</NavLink>
          {(user?.role === "ADMIN" ||
            user?.role === "OPERATOR" ||
            user?.role === "COORDINATOR") && (
            <NavLink to="/resources">Recursos</NavLink>
          )}
          <NavLink to="/alerts">Alertas</NavLink>
          {user?.role === "CITIZEN" && (
            <NavLink to="/subscriptions">Subscrições</NavLink>
          )}
          <NavLink to="/profile">Perfil</NavLink>
        </nav>
        <div className="app-user">
          <span>
            {user?.name} ({user?.role})
          </span>
          <button type="button" onClick={handleLogout} className="btn btn-link">
            Sair
          </button>
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}