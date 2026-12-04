import { useParams, useNavigate, Link } from 'react-router-dom';
import { useState } from 'react';
import { useAsync } from '../hooks/useAsync';
import { utilizadoresApi } from '../api/utilizadores';
import { useToast } from '../contexts/ToastContext';
import { useAppData } from '../contexts/AppDataContext';
import DataState from '../components/DataState';
import ConfirmDialog from '../components/ConfirmDialog';
import TarefaCard from '../components/TarefaCard';
import styles from './UtilizadorDetailPage.module.css';

export default function UtilizadorDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { refetchUtilizadores } = useAppData();

  const { data, loading, error, refetch } = useAsync(
    async (signal) => {
      const [utilizador, tarefas] = await Promise.all([
        utilizadoresApi.obter(id, { signal }),
        utilizadoresApi.tarefas(id, { signal })
      ]);
      return { utilizador, tarefas };
    },
    [id]
  );

  const [confirmar, setConfirmar] = useState(false);
  const [aEliminar, setAEliminar] = useState(false);

  async function eliminar() {
    setAEliminar(true);
    try {
      await utilizadoresApi.eliminar(id);
      toast.sucesso('Utilizador eliminado.');
      await refetchUtilizadores();
      navigate('/utilizadores');
    } catch (e) {
      toast.erro(e.message || 'Erro ao eliminar. O utilizador pode ter tarefas associadas.');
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
              <h2>{data.utilizador.nome}</h2>
              <dl className={styles.meta}>
                <dt>Email</dt><dd>{data.utilizador.email}</dd>
              </dl>
              <div className={styles.acoes}>
                <Link to={`/utilizadores/${id}/editar`} className={styles.editar}>Editar</Link>
                <button type="button" className={styles.eliminar} onClick={() => setConfirmar(true)}>Eliminar</button>
                <Link to="/utilizadores" className={styles.voltar}>Voltar</Link>
              </div>
            </article>

            <div className={styles.tarefas}>
              <h3>Tarefas deste utilizador</h3>
              {data.tarefas.length === 0 ? <p>Nenhuma tarefa associada.</p> : (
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
        titulo="Eliminar utilizador"
        mensagem={`Tem a certeza que quer eliminar "${data?.utilizador?.nome}"? Se existirem tarefas associadas, a API vai bloquear.`}
        onConfirm={eliminar}
        onCancel={() => setConfirmar(false)}
        loading={aEliminar}
      />
    </section>
  );
}