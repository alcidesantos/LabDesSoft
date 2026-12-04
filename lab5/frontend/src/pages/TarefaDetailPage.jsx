import { useParams, useNavigate, Link } from 'react-router-dom';
import { useState } from 'react';
import { useAsync } from '../hooks/useAsync';
import { tarefasApi } from '../api/tarefas';
import { useToast } from '../contexts/ToastContext';
import DataState from '../components/DataState';
import ConfirmDialog from '../components/ConfirmDialog';
import styles from './TarefaDetailPage.module.css';

export default function TarefaDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: tarefa, loading, error, refetch } = useAsync(
    (signal) => tarefasApi.obter(id, { signal }),
    [id]
  );
  const [confirmar, setConfirmar] = useState(false);
  const [aEliminar, setAEliminar] = useState(false);

  async function eliminar() {
    setAEliminar(true);
    try {
      await tarefasApi.eliminar(id);
      toast.sucesso('Tarefa eliminada.');
      navigate('/tarefas');
    } catch (e) {
      toast.erro(e.message || 'Erro ao eliminar.');
    } finally {
      setAEliminar(false);
      setConfirmar(false);
    }
  }

  return (
    <section>
      <DataState loading={loading} error={error} onRetry={refetch}>
        {tarefa && (
          <article className={styles.detalhe}>
            <h2>{tarefa.titulo}</h2>
            <dl className={styles.meta}>
              <dt>Estado</dt><dd>{tarefa.estado}</dd>
              <dt>Prioridade</dt><dd>{tarefa.prioridade}</dd>
              <dt>Projeto</dt><dd>#{tarefa.id_projecto}</dd>
              <dt>Utilizador</dt><dd>{tarefa.id_utilizador ? `#${tarefa.id_utilizador}` : '—'}</dd>
            </dl>
            <div className={styles.acoes}>
              <Link to={`/tarefas/${id}/editar`} className={styles.editar}>Editar</Link>
              <button type="button" className={styles.eliminar} onClick={() => setConfirmar(true)}>
                Eliminar
              </button>
              <Link to="/tarefas" className={styles.voltar}>Voltar</Link>
            </div>
          </article>
        )}
      </DataState>

      <ConfirmDialog
        open={confirmar}
        titulo="Eliminar tarefa"
        mensagem={`Tem a certeza que quer eliminar "${tarefa?.titulo}"? Esta acção não pode ser revertida.`}
        onConfirm={eliminar}
        onCancel={() => setConfirmar(false)}
        loading={aEliminar}
      />
    </section>
  );
}