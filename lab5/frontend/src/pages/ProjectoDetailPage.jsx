import { useParams, useNavigate, Link } from 'react-router-dom';
import { useState } from 'react';
import { useAsync } from '../hooks/useAsync';
import { projectosApi } from '../api/projectos';
import { useToast } from '../contexts/ToastContext';
import { useAppData } from '../contexts/AppDataContext';
import { useAuth } from '../contexts/AuthContext';
import DataState from '../components/DataState';
import ConfirmDialog from '../components/ConfirmDialog';
import TarefaCard from '../components/TarefaCard';
import styles from './ProjectoDetailPage.module.css';

export default function ProjectoDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { refetchProjectos } = useAppData();
  
  const { data, loading, error, refetch } = useAsync(
    async (signal) => {
      const [projeto, tarefas] = await Promise.all([
        projectosApi.obter(id, { signal }),
        projectosApi.tarefas(id, { signal })
      ]);
      return { projeto, tarefas };
    },
    [id]
  );

  const [confirmar, setConfirmar] = useState(false);
  const [aEliminar, setAEliminar] = useState(false);

  async function eliminar() {
    setAEliminar(true);
    try {
      await projectosApi.eliminar(id);
      toast.sucesso('Projecto eliminado.');
      await refetchProjectos();
      navigate('/projectos');
    } catch (e) {
      toast.erro(e.message || 'Erro ao eliminar. O projecto pode ter tarefas associadas.');
    } finally {
      setAEliminar(false);
      setConfirmar(false);
    }
  }

  return (
    <section>
      <DataState loading={loading} error={error} onRetry={refetch}>
        {data && (
          <div className={styles.container}>
            <article className={styles.detalhe}>
              <h2>{data.projeto.nome}</h2>
              <dl className={styles.meta}>
                <dt>Estado</dt><dd>{data.projeto.estado}</dd>
                <dt>Descrição</dt><dd>{data.projeto.descricao || '—'}</dd>
              </dl>
              <div className={styles.acoes}>
                {user?.role === 'admin' && (
                  <>
                    <Link to={`/projectos/${id}/editar`} className={styles.editar}>Editar</Link>
                    <button type="button" className={styles.eliminar} onClick={() => setConfirmar(true)}>
                      Eliminar
                    </button>
                  </>
                )}
                <Link to="/projectos" className={styles.voltar}>Voltar</Link>
              </div>
            </article>

            <div className={styles.tarefas}>
              <h3>Tarefas deste projecto</h3>
              {data.tarefas.length === 0 ? (
                <p>Nenhuma tarefa associada.</p>
              ) : (
                <ul className={styles.listaTarefas}>
                  {data.tarefas.map((t) => <TarefaCard key={t.id} tarefa={t} />)}
                </ul>
              )}
            </div>
          </div>
        )}
      </DataState>

      <ConfirmDialog
        open={confirmar}
        titulo="Eliminar projecto"
        mensagem={`Tem a certeza que quer eliminar "${data?.projeto?.nome}"? Se existirem tarefas associadas, a API vai bloquear a eliminação.`}
        onConfirm={eliminar}
        onCancel={() => setConfirmar(false)}
        loading={aEliminar}
      />
    </section>
  );
}