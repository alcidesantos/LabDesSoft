import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import styles from './ProjectoCard.module.css';

export default function ProjectoCard({ projecto }) {
  const { user } = useAuth();
  return (
    <li className={styles.card}>
      <div className={styles.info}>
        <h3 className={styles.titulo}>
          <Link to={`/projectos/${projecto.id}`}>{projecto.nome}</Link>
        </h3>
        <p className={styles.meta}>
          <span className={styles.badge}>{projecto.estado}</span>
          {projecto.descricao && <span className={styles.descricao}>{projecto.descricao}</span>}
        </p>
      </div>
      {user?.role === 'admin' && (
        <div className={styles.acoes}>
          <Link to={`/projectos/${projecto.id}/editar`} className={styles.editar}>Editar</Link>
        </div>
      )}
    </li>
  );
}