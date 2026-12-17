// frontend/src/pages/SubscriptionsPage.jsx
import { useEffect, useState } from "react";
import {
  listSubscriptions,
  subscribe,
  unsubscribe,
} from "../services/subscriptions";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import EmptyState from "../components/EmptyState";

export default function SubscriptionsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [subs, setSubs] = useState([]);
  const [regiao, setRegiao] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  async function carregar() {
    setLoading(true);
    setError(null);
    try {
      const res = await listSubscriptions();
      setSubs(res.subscriptions);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  async function subscrever(e) {
    e.preventDefault();
    setFormError(null);
    if (!regiao.trim()) {
      setFormError(new Error("Indica uma região."));
      return;
    }
    setSubmitting(true);
    try {
      await subscribe(regiao.trim());
      setRegiao("");
      await carregar();
    } catch (err) {
      setFormError(err);
    } finally {
      setSubmitting(false);
    }
  }

  async function remover(id) {
    if (!confirm("Remover esta subscrição?")) return;
    try {
      await unsubscribe(id);
      await carregar();
    } catch (e) {
      setError(e);
    }
  }

  return (
    <section>
      <div className="page-header">
        <h2>Subscrições de alertas</h2>
      </div>

      <div className="panel">
        <h3>Subscrever uma região</h3>
        <form onSubmit={subscrever} className="form">
          <div className="form-row">
            <label className="form-field">
              <span>Região</span>
              <input
                type="text"
                value={regiao}
                onChange={(e) => setRegiao(e.target.value)}
                placeholder="ex.: Santarém"
                required
              />
            </label>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "A subscrever..." : "Subscrever"}
            </button>
          </div>
          {formError && <ErrorMessage error={formError} />}
        </form>
      </div>

      <h3>As minhas subscrições</h3>

      {loading && <Loading text="A carregar subscrições..." />}
      {error && <ErrorMessage error={error} onRetry={carregar} />}

      {!loading && !error && subs.length === 0 && (
        <EmptyState
          title="Sem subscrições"
          description="Ainda não subscreveste nenhuma região."
        />
      )}

      {!loading && !error && subs.length > 0 && (
        <div className="incidents-list">
          {subs.map((s) => (
            <div key={s.id} className="incident-card">
              <div className="incident-card-header">
                <strong>{s.region}</strong>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => remover(s.id)}
                >
                  Remover
                </button>
              </div>
              <div className="incident-card-meta">
                <span>
                  Subscrito em {new Date(s.createdAt).toLocaleString("pt-PT")}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}