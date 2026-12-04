import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import styles from './Layout.module.css';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  function handleLogout() {
    logout();
    toast.sucesso('Sessão terminada.');
    navigate('/login', { replace: true });
  }

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <h1 className={styles.logo}>Lab5</h1>
        <nav className={styles.nav} aria-label="Navegação principal">
          <NavLink
            to="/tarefas"
            className={({ isActive }) => (isActive ? `${styles.link} ${styles.ativo}` : styles.link)}
          >
            Tarefas
          </NavLink>
          <NavLink
            to="/projectos"
            className={({ isActive }) => (isActive ? `${styles.link} ${styles.ativo}` : styles.link)}
          >
            Projectos
          </NavLink>
          {user?.role === 'admin' && (
            <NavLink
              to="/utilizadores"
              className={({ isActive }) => (isActive ? `${styles.link} ${styles.ativo}` : styles.link)}
            >
              Utilizadores
            </NavLink>
          )}
        </nav>
        <div className={styles.sessao}>
          <span className={styles.utilizador}>
            {user?.nome} <small>({user?.role})</small>
          </span>
          <button type="button" className={styles.sair} onClick={handleLogout}>
            Sair
          </button>
        </div>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}