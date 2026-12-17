// frontend/src/pages/LoginPage.jsx
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ErrorMessage from "../components/ErrorMessage";

// Credenciais de demonstração (coincidem com o seed do backend).
// Em produção, esta lista NÃO existiria.
const CONTAS_DEMO = [
  { papel: "Cidadão (Santarém)", email: "cidadao.santarem@exemplo.pt", password: "CidadaoDemo!2026" },
  { papel: "Cidadão (Lisboa)", email: "cidadao.lisboa@exemplo.pt", password: "CidadaoDemo!2026" },
  { papel: "Operador (Santarém)", email: "operador.santarem@catastrofes.pt", password: "OperDemo!2026" },
  { papel: "Coordenador (Santarém)", email: "coordenador.santarem@catastrofes.pt", password: "CoordDemo!2026" },
  { papel: "Administrador", email: "admin@catastrofes.pt", password: "AdminDemo!2026" },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (!email || !password) {
      setError("Preenche o email e a password.");
      return;
    }
    setSubmitting(true);
    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <h2>Iniciar sessão</h2>

      <form onSubmit={handleSubmit} className="form">
        <label className="form-field">
          <span>Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </label>
        <label className="form-field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        <ErrorMessage error={error} />
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "A entrar..." : "Entrar"}
        </button>
      </form>

      <p>
        Não tens conta? <Link to="/register">Registar</Link>
      </p>

      <div className="demo-accounts">
        <h3>Contas de demonstração</h3>
        <p className="demo-hint">
          Seleciona e copia as credenciais para os campos acima. (Apenas para demonstração.)
        </p>
        <ul className="demo-list">
          {CONTAS_DEMO.map((conta) => (
            <li key={conta.email} className="demo-item">
              <span className="demo-role">{conta.papel}</span>
              <code className="demo-cred">Email: {conta.email}</code>
              <code className="demo-cred">Password: {conta.password}</code>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}