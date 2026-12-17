// frontend/src/pages/RegisterPage.jsx
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ErrorMessage from "../components/ErrorMessage";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "", name: "", region: "" });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (form.password.length < 8) {
      setError("A password deve ter pelo menos 8 caracteres.");
      return;
    }
    setSubmitting(true);
    try {
      await register({
        email: form.email,
        password: form.password,
        name: form.name,
        region: form.region || undefined,
      });
      navigate("/");
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <h2>Criar conta</h2>
      <form onSubmit={handleSubmit} className="form">
        <label className="form-field">
          <span>Nome</span>
          <input type="text" value={form.name} onChange={update("name")} required />
        </label>
        <label className="form-field">
          <span>Email</span>
          <input type="email" value={form.email} onChange={update("email")} required />
        </label>
        <label className="form-field">
          <span>Password (mín. 8 caracteres)</span>
          <input type="password" value={form.password} onChange={update("password")} required />
        </label>
        <label className="form-field">
          <span>Região (opcional)</span>
          <input type="text" value={form.region} onChange={update("region")} />
        </label>
        <ErrorMessage error={error} />
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "A criar..." : "Criar conta"}
        </button>
      </form>
      <p>
        Já tens conta? <Link to="/login">Entrar</Link>
      </p>
    </div>
  );
}