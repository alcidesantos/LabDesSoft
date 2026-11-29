import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section style={{ textAlign: 'center', padding: '2rem' }}>
      <h2>404 — Página não encontrada</h2>
      <p>O endereço que procura não existe.</p>
      <Link to="/tarefas">Voltar às tarefas</Link>
    </section>
  );
}