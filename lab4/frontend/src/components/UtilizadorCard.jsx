import { Link } from 'react-router-dom';
import styles from './UtilizadorCard.module.css';

export default function UtilizadorCard({ utilizador }) {
  return (
    <li className={styles.card}>
      <div className={styles.info}>
        <h3 className={styles.titulo}>
          <Link to={`/utilizadores/${utilizador.id}`}>{utilizador.nome}</Link>
        </h3>
        <p className={styles.meta}>{utilizador.email}</p>
      </div>
      <div className={styles.acoes}>
        <Link to={`/utilizadores/${utilizador.id}/editar`} className={styles.editar}>Editar</Link>
      </div>
    </li>
  );
}