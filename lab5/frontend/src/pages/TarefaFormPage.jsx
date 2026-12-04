import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { tarefaSchema, ESTADOS, PRIORIDADES } from '../schemas/tarefa';
import { tarefasApi } from '../api/tarefas';
import { useAppData } from '../contexts/AppDataContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import Field from '../components/Field';
import styles from './TarefaFormPage.module.css';

export default function TarefaFormPage() {
  const { id } = useParams();
  const editar = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { projectos, utilizadores, loading: loadingDados } = useAppData();
  const [erroGeral, setErroGeral] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(tarefaSchema),
    defaultValues: {
      titulo: '',
      estado: 'aberta',
      prioridade: 'media',
      id_projecto: '',
      id_utilizador: '',
    },
  });

  useEffect(() => {
    if (!editar) return;
    let cancelado = false;
    tarefasApi.obter(id).then((t) => {
      if (cancelado) return;
      reset({
        titulo: t.titulo,
        estado: t.estado,
        prioridade: t.prioridade,
        id_projecto: t.id_projecto,
        id_utilizador: t.id_utilizador ?? '',
      });
    }).catch((e) => {
      if (!cancelado) setErroGeral(e.message);
    });
    return () => { cancelado = true; };
  }, [editar, id, reset]);

  async function onSubmit(dados) {
    setErroGeral(null);
    const payload = { ...dados };
    // Normalizar
    if (payload.id_utilizador === '' || payload.id_utilizador === undefined) {
      payload.id_utilizador = null;
    } else {
      payload.id_utilizador = Number(payload.id_utilizador);
    }
    // Um user não escolhe o dono (o backend força)
    if (user?.role !== 'admin') {
      delete payload.id_utilizador;
    }

    try {
      if (editar) {
        await tarefasApi.atualizar(id, payload);
        toast.sucesso('Tarefa atualizada.');
      } else {
        await tarefasApi.criar(payload);
        toast.sucesso('Tarefa criada.');
      }
      navigate('/tarefas');
    } catch (e) {
      if (e.details) {
        Object.entries(e.details).forEach(([campo, msgs]) => {
          setError(campo, { type: 'server', message: Array.isArray(msgs) ? msgs[0] : msgs });
        });
        setErroGeral('Corrija os campos assinalados.');
      } else {
        setErroGeral(e.message || 'Erro ao guardar.');
      }
    }
  }

  if (loadingDados) return <p>A carregar dados auxiliares...</p>;

  return (
    <section>
      <h2>{editar ? 'Editar tarefa' : 'Nova tarefa'}</h2>
      <form onSubmit={handleSubmit(onSubmit)} className={styles.form} noValidate>
        {erroGeral && <p className={styles.erroGeral} role="alert">{erroGeral}</p>}

        <Field label="Título" name="titulo" error={errors.titulo?.message} required>
          <input id="titulo" type="text" {...register('titulo')} aria-invalid={!!errors.titulo} />
        </Field>

        <Field label="Estado" name="estado" error={errors.estado?.message} required>
          <select id="estado" {...register('estado')}>
            {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        </Field>

        <Field label="Prioridade" name="prioridade" error={errors.prioridade?.message} required>
          <select id="prioridade" {...register('prioridade')}>
            {PRIORIDADES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </Field>

        <Field label="Projecto" name="id_projecto" error={errors.id_projecto?.message} required>
          <select id="id_projecto" {...register('id_projecto')}>
            <option value="">— Escolher —</option>
            {projectos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
        </Field>

        {/* Apenas admin escolhe o utilizador atribuído */}
        {user?.role === 'admin' && (
          <Field label="Utilizador" name="id_utilizador" error={errors.id_utilizador?.message} hint="Opcional">
            <select id="id_utilizador" {...register('id_utilizador')}>
              <option value="">— Nenhum —</option>
              {utilizadores.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
            </select>
          </Field>
        )}

        <div className={styles.acoes}>
          <button type="button" className={styles.cancelar} onClick={() => navigate(-1)} disabled={isSubmitting}>
            Cancelar
          </button>
          <button type="submit" className={styles.guardar} disabled={isSubmitting}>
            {isSubmitting ? 'A guardar...' : (editar ? 'Guardar alterações' : 'Criar tarefa')}
          </button>
        </div>
      </form>
    </section>
  );
}