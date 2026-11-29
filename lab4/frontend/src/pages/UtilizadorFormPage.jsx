import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { utilizadorSchema } from '../schemas/utilizador';
import { utilizadoresApi } from '../api/utilizadores';
import { useAppData } from '../contexts/AppDataContext';
import { useToast } from '../contexts/ToastContext';
import Field from '../components/Field';
import styles from './UtilizadorFormPage.module.css';

export default function UtilizadorFormPage() {
  const { id } = useParams();
  const editar = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const { refetchUtilizadores } = useAppData();
  const [erroGeral, setErroGeral] = useState(null);

  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(utilizadorSchema),
    defaultValues: { nome: '', email: '' },
  });

  useEffect(() => {
    if (!editar) return;
    let cancelado = false;
    utilizadoresApi.obter(id).then((u) => {
      if (!cancelado) reset({ nome: u.nome, email: u.email });
    }).catch((e) => { if (!cancelado) setErroGeral(e.message); });
    return () => { cancelado = true; };
  }, [editar, id, reset]);

  async function onSubmit(dados) {
    setErroGeral(null);
    try {
      if (editar) {
        await utilizadoresApi.atualizar(id, dados);
        toast.sucesso('Utilizador atualizado.');
      } else {
        await utilizadoresApi.criar(dados);
        toast.sucesso('Utilizador criado.');
      }
      await refetchUtilizadores();
      navigate('/utilizadores');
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
      <h2>{editar ? 'Editar utilizador' : 'Novo utilizador'}</h2>
      <form onSubmit={handleSubmit(onSubmit)} className={styles.form} noValidate>
        {erroGeral && <p className={styles.erroGeral} role="alert">{erroGeral}</p>}

        <Field label="Nome" name="nome" error={errors.nome?.message} required>
          <input id="nome" type="text" {...register('nome')} aria-invalid={!!errors.nome} />
        </Field>

        <Field label="Email" name="email" error={errors.email?.message} required>
          <input id="email" type="email" {...register('email')} aria-invalid={!!errors.email} />
        </Field>

        <div className={styles.acoes}>
          <button type="button" className={styles.cancelar} onClick={() => navigate(-1)} disabled={isSubmitting}>Cancelar</button>
          <button type="submit" className={styles.guardar} disabled={isSubmitting}>
            {isSubmitting ? 'A guardar...' : (editar ? 'Guardar alterações' : 'Criar utilizador')}
          </button>
        </div>
      </form>
    </section>
  );
}