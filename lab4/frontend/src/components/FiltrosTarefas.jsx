import { ESTADOS, PRIORIDADES } from '../schemas/tarefa';
import styles from './FiltrosTarefas.module.css';

export default function FiltrosTarefas({ filtros, onChange }) {
  function atualizar(campo, valor) {
    onChange({ ...filtros, [campo]: valor });
  }

  return (
    <form className={styles.filtros} onSubmit={(e) => e.preventDefault()}>
      <div className={styles.campo}>
        <label htmlFor="filtro-q">Pesquisar</label>
        <input
          id="filtro-q"
          type="search"
          placeholder="Título..."
          value={filtros.q || ''}
          onChange={(e) => atualizar('q', e.target.value)}
        />
      </div>
      <div className={styles.campo}>
        <label htmlFor="filtro-estado">Estado</label>
        <select
          id="filtro-estado"
          value={filtros.estado || ''}
          onChange={(e) => atualizar('estado', e.target.value)}
        >
          <option value="">Todos</option>
          {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
      </div>
      <div className={styles.campo}>
        <label htmlFor="filtro-prioridade">Prioridade</label>
        <select
          id="filtro-prioridade"
          value={filtros.prioridade || ''}
          onChange={(e) => atualizar('prioridade', e.target.value)}
        >
          <option value="">Todas</option>
          {PRIORIDADES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
    </form>
  );
}