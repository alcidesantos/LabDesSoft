import { Link } from 'react-router-dom';
import { useProjectos } from '../hooks/useProjectos';
import { useAuth } from '../contexts/AuthContext';
import DataState from '../components/DataState';
import ProjectoCard from '../components/ProjectoCard';
import styles from './ProjectosPage.module.css';

export default function ProjectosPage() {
  const { data, loading, error, refetch } = useProjectos();
  const { user } = useAuth();

  return (
    <section>
      <header className={styles.cabecalho}>
        <h2>Projectos</h2>
        {user?.role === 'admin' && (
          <Link to="/projectos/novo" className={styles.novo}>+ Novo projeto</Link>
        )}
      </header>

      <DataState
        loading={loading}
        error={error}
        empty={data !== null && data.length === 0}
        onRetry={refetch}
        vazioMensagem="Não existem projectos."
      >
        <ul className={styles.lista}>
          {data?.map((p) => <ProjectoCard key={p.id} projecto={p} />)}
        </ul>
      </DataState>
    </section>
  );
}