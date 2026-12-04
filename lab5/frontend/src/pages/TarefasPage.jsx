import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTarefas } from '../hooks/useTarefas';
import DataState from '../components/DataState';
import FiltrosTarefas from '../components/FiltrosTarefas';
import TarefaCard from '../components/TarefaCard';
import styles from './TarefasPage.module.css';

export default function TarefasPage() {
  const [filtros, setFiltros] = useState({});
  const { data, loading, error, refetch } = useTarefas(filtros);

  return (
    <section>
      <header className={styles.cabecalho}>
        <h2>Tarefas</h2>
        <Link to="/tarefas/nova" className={styles.novo}>+ Nova tarefa</Link>
      </header>

      <FiltrosTarefas filtros={filtros} onChange={setFiltros} />

      <DataState
        loading={loading}
        error={error}
        empty={data !== null && data.length === 0}
        onRetry={refetch}
        vazioMensagem="Não existem tarefas com os filtros atuais."
      >
        <ul className={styles.lista}>
          {data?.map((t) => <TarefaCard key={t.id} tarefa={t} />)}
        </ul>
      </DataState>
    </section>
  );
}