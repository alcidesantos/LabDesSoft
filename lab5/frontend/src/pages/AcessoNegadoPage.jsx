import { Link } from 'react-router-dom';

export default function AcessoNegadoPage() {
  return (
    <section style={{ textAlign: 'center', padding: '3rem' }}>
      <h2>403 — Acesso Negado</h2>
      <p>Não tem permissões para aceder a esta página.</p>
      <p>Se acredita que isto é um erro, contacte o administrador.</p>
      <Link to="/tarefas" style={{ display: 'inline-block', marginTop: '1rem', color: 'blue' }}>
        Voltar às Tarefas
      </Link>
    </section>
  );
}