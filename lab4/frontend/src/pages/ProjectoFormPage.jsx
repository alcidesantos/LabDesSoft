import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { projectoSchema } from '../schemas/projecto';
import { projectosApi } from '../api/projectos';
import { useAppData } from '../contexts/AppDataContext';
import { useToast } from '../contexts/ToastContext';
import Field from '../components/Field';
import styles from './ProjectoFormPage.module.css';

export default function ProjectoFormPage() {
  const { id } = useParams();
  const editar = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const { refetchProjectos } = useAppData();
  const [erroGeral, setErroGeral] = useState(null);

  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(projectoSchema),
    defaultValues: { nome: '', descricao: '', estado: 'ativo' },
  });

  useEffect(() => {
    if (!editar) return;
    let cancelado = false;
    projectosApi.obter(id).then((p) => {
      if (!cancelado) reset({ nome: p.nome, descricao: p.descricao || '', estado: p.estado });
    }).catch((e) => { if (!cancelado) setErroGeral(e.message); });
    return () => { cancelado = true; };
  }, [editar, id, reset]);

  async function onSubmit(dados) {
    setErroGeral(null);
    try {
      if (editar) {
        await projectosApi.atualizar(id, dados);
        toast.sucesso('Projecto atualizado.');
      } else {
        await projectosApi.criar(dados);
        toast.sucesso('Projecto criado.');
      }
      await refetchProjectos();
      navigate('/projectos');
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

  return (
    <section>
      <h2>{editar ? 'Editar projecto' : 'Novo projecto'}</h2>
      <form onSubmit={handleSubmit(onSubmit)} className={styles.form} noValidate>
        {erroGeral && <p className={styles.erroGeral} role="alert">{erroGeral}</p>}

        <Field label="Nome" name="nome" error={errors.nome?.message} required>
          <input id="nome" type="text" {...register('nome')} aria-invalid={!!errors.nome} />
        </Field>

        <Field label="Descrição" name="descricao" error={errors.descricao?.message}>
          <textarea id="descricao" rows={3} {...register('descricao')} />
        </Field>

        <Field label="Estado" name="estado" error={errors.estado?.message} required>
          <input id="estado" type="text" {...register('estado')} aria-invalid={!!errors.estado} />
        </Field>

        <div className={styles.acoes}>
          <button type="button" className={styles.cancelar} onClick={() => navigate(-1)} disabled={isSubmitting}>Cancelar</button>
          <button type="submit" className={styles.guardar} disabled={isSubmitting}>
            {isSubmitting ? 'A guardar...' : (editar ? 'Guardar alterações' : 'Criar projecto')}
          </button>
        </div>
      </form>
    </section>
  );
}