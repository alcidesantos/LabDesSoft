import { Link } from 'react-router-dom';
import styles from './ProjectoCard.module.css';

export default function ProjectoCard({ projecto }) {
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
      <div className={styles.acoes}>
        <Link to={`/projectos/${projecto.id}/editar`} className={styles.editar}>Editar</Link>
      </div>
    </li>
  );
}