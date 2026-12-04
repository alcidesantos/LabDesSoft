import { NavLink, Outlet } from 'react-router-dom';
import styles from './Layout.module.css';

export default function Layout() {
  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <h1 className={styles.logo}>Lab4</h1>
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
          <NavLink
            to="/utilizadores"
            className={({ isActive }) => (isActive ? `${styles.link} ${styles.ativo}` : styles.link)}
          >
            Utilizadores
          </NavLink>
        </nav>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}