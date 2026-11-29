import { Link } from 'react-router-dom';
import { useUtilizadores } from '../hooks/useUtilizadores';
import DataState from '../components/DataState';
import UtilizadorCard from '../components/UtilizadorCard';
import styles from './UtilizadoresPage.module.css';

export default function UtilizadoresPage() {
  const { data, loading, error, refetch } = useUtilizadores();

  return (
    <section>
      <header className={styles.cabecalho}>
        <h2>Utilizadores</h2>
        <Link to="/utilizadores/novo" className={styles.novo}>+ Novo utilizador</Link>
      </header>

      <DataState loading={loading} error={error} empty={data !== null && data.length === 0} onRetry={refetch} vazioMensagem="Não existem utilizadores.">
        <ul className={styles.lista}>
          {data?.map((u) => <UtilizadorCard key={u.id} utilizador={u} />)}
        </ul>
      </DataState>
    </section>
  );
}