import { useState } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema } from '../schemas/auth';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import Field from '../components/Field';
import styles from './LoginPage.module.css';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [erroGeral, setErroGeral] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  // Se já está autenticado, não mostrar o login
  if (user) {
    const destino = location.state?.from?.pathname || '/tarefas';
    return <Navigate to={destino} replace />;
  }

  async function onSubmit(dados) {
    setErroGeral(null);
    try {
      await login(dados.email, dados.password);
      toast.sucesso('Sessão iniciada.');
      const destino = location.state?.from?.pathname || '/tarefas';
      navigate(destino, { replace: true });
    } catch (e) {
      // Mensagem genérica (o backend já devolve "Credenciais inválidas")
      setErroGeral(e.message || 'Credenciais inválidas');
    }
  }

  return (
    <div className={styles.container}>
      <form onSubmit={handleSubmit(onSubmit)} className={styles.form} noValidate>
        <h2 className={styles.titulo}>Iniciar sessão</h2>

        {erroGeral && (
          <p className={styles.erroGeral} role="alert">
            {erroGeral}
          </p>
        )}

        <Field label="Email" name="email" error={errors.email?.message} required>
          <input
            id="email"
            type="email"
            autoComplete="email"
            {...register('email')}
            aria-invalid={!!errors.email}
          />
        </Field>

        <Field label="Password" name="password" error={errors.password?.message} required>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            {...register('password')}
            aria-invalid={!!errors.password}
          />
        </Field>

        <button type="submit" className={styles.submeter} disabled={isSubmitting}>
          {isSubmitting ? 'A entrar...' : 'Entrar'}
        </button>

        <p className={styles.dica}>
          Conta de teste: <code>ana@minhaempresa.pt</code> / <code>password123</code> (admin)
          <br />
          <code>bruno@minhaempresa.pt</code> / <code>password123</code> (user)
        </p>
      </form>
    </div>
  );
}