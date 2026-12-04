import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p style={{ padding: '2rem' }}>A carregar sessão...</p>;
  }

  if (!user) {
    // Guardar de onde veio, para redirecionar após login
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <section style={{ padding: '2rem' }}>
        <h2>Sem autorização</h2>
        <p>Não tem autorização para aceder a esta página.</p>
      </section>
    );
  }

  return children;
}