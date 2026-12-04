import { Link } from 'react-router-dom';
import styles from './TarefaCard.module.css';

export default function TarefaCard({ tarefa }) {
  return (
    <li className={styles.card}>
      <div className={styles.info}>
        <h3 className={styles.titulo}>
          <Link to={`/tarefas/${tarefa.id}`}>{tarefa.titulo}</Link>
        </h3>
        <p className={styles.meta}>
          <span className={`${styles.badge} ${styles[tarefa.estado]}`}>{tarefa.estado}</span>
          <span className={`${styles.badge} ${styles[tarefa.prioridade]}`}>{tarefa.prioridade}</span>
          <span className={styles.ids}>
            Projecto #{tarefa.id_projecto}
            {tarefa.id_utilizador ? ` · Utilizador #${tarefa.id_utilizador}` : ''}
          </span>
        </p>
      </div>
      <div className={styles.acoes}>
        <Link to={`/tarefas/${tarefa.id}/editar`} className={styles.editar}>
          Editar
        </Link>
      </div>
    </li>
  );
}