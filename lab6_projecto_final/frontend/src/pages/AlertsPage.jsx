// frontend/src/pages/AlertsPage.jsx
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
  listAlerts,
  createAlert,
  updateAlert,
  deleteAlert,
} from "../services/alerts";
import { useSse } from "../hooks/useSse";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import EmptyState from "../components/EmptyState";
import AlertForm from "../components/AlertForm";

const NIVEIS = [
  { value: "", label: "Todos os níveis" },
  { value: "INFO", label: "Informação" },
  { value: "WARNING", label: "Aviso" },
  { value: "SEVERE", label: "Grave" },
];

const NIVEL_LABEL = {
  INFO: "Informação",
  WARNING: "Aviso",
  SEVERE: "Grave",
};

const NIVEL_CLASS = {
  INFO: "badge-info",
  WARNING: "badge-warning",
  SEVERE: "badge-severe",
};

export default function AlertsPage() {
  const { user } = useAuth();
  const isCoordenador = user?.role === "COORDINATOR";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [filtros, setFiltros] = useState({ region: "", level: "", all: false });

  const [mostrarForm, setMostrarForm] = useState(false);
  const [editando, setEditando] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  async function carregar() {
    setLoading(true);
    setError(null);
    try {
      const res = await listAlerts({
        region: filtros.region || undefined,
        level: filtros.level || undefined,
        all: filtros.all || undefined,
      });
      setAlerts(res.alerts);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtros.region, filtros.level, filtros.all]);

  // Feed em tempo real: quando chega um alert.created, recarrega a lista.
  useSse((evento, payload) => {
    if (evento === "alert.created") {
      // Recarrega para respeitar filtros e mostrar os dados completos.
      carregar();
    }
  });

  function atualizarFiltro(field) {
    return (e) => setFiltros({ ...filtros, [field]: e.target.value });
  }

  function abrirCriar() {
    setEditando(null);
    setFormError(null);
    setMostrarForm(true);
  }

  function abrirEditar(a) {
    setEditando(a);
    setFormError(null);
    setMostrarForm(true);
  }

  function fecharForm() {
    setMostrarForm(false);
    setEditando(null);
    setFormError(null);
  }

  async function submeter(payload) {
    setSubmitting(true);
    setFormError(null);
    try {
      if (editando) {
        await updateAlert(editando.id, payload);
      } else {
        await createAlert(payload);
      }
      fecharForm();
      await carregar();
    } catch (e) {
      setFormError(e);
    } finally {
      setSubmitting(false);
    }
  }

  async function remover(a) {
    if (!confirm(`Remover o alerta "${a.title}"?`)) return;
    try {
      await deleteAlert(a.id);
      await carregar();
    } catch (e) {
      setError(e);
    }
  }

  return (
    <section>
      <div className="page-header">
        <h2>Alertas</h2>
        {isCoordenador && (
          <button type="button" className="btn btn-primary" onClick={abrirCriar}>
            Novo alerta
          </button>
        )}
      </div>

      {mostrarForm && (
        <div className="panel">
          <h3>{editando ? `Editar "${editando.title}"` : "Novo alerta"}</h3>
          <AlertForm
            initial={
              editando
                ? {
                    title: editando.title,
                    message: editando.message,
                    level: editando.level,
                    region: editando.region,
                    startsAt: editando.startsAt.slice(0, 16),
                    endsAt: editando.endsAt.slice(0, 16),
                  }
                : undefined
            }
            onSubmit={submeter}
            onCancel={fecharForm}
            submitting={submitting}
          />
          {formError && <ErrorMessage error={formError} />}
        </div>
      )}

      <div className="filters">
        <label className="form-field">
          <span>Nível</span>
          <select value={filtros.level} onChange={atualizarFiltro("level")}>
            {NIVEIS.map((n) => (
              <option key={n.value} value={n.value}>
                {n.label}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          <span>Região</span>
          <input
            type="text"
            value={filtros.region}
            onChange={atualizarFiltro("region")}
            placeholder="ex.: Santarém"
          />
        </label>
        <label className="form-field form-field-inline">
          <input
            type="checkbox"
            checked={filtros.all}
            onChange={(e) => setFiltros({ ...filtros, all: e.target.checked })}
          />
          <span>Mostrar todos (incluir expirados)</span>
        </label>
      </div>

      {loading && <Loading text="A carregar alertas..." />}
      {error && <ErrorMessage error={error} onRetry={carregar} />}

      {!loading && !error && alerts.length === 0 && (
        <EmptyState
          title="Sem alertas"
          description="Não há alertas ativos que correspondam aos filtros."
        />
      )}

      {!loading && !error && alerts.length > 0 && (
        <div className="incidents-list">
          {alerts.map((a) => {
            const ativo = new Date(a.startsAt) <= new Date() && new Date() <= new Date(a.endsAt);
            return (
              <div key={a.id} className="incident-card">
                <div className="incident-card-header">
                  <strong>{a.title}</strong>
                  <span className={`badge ${NIVEL_CLASS[a.level]}`}>
                    {NIVEL_LABEL[a.level] || a.level}
                  </span>
                </div>
                <p className="incident-card-desc">{a.message}</p>
                <div className="incident-card-meta">
                  <span>{a.region}</span>
                  <span>
                    {new Date(a.startsAt).toLocaleString("pt-PT")} →{" "}
                    {new Date(a.endsAt).toLocaleString("pt-PT")}
                  </span>
                  <span>{ativo ? "Ativo" : "Expirado"}</span>
                </div>
                {isCoordenador && (
                  <div className="incident-card-actions">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => abrirEditar(a)}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => remover(a)}
                    >
                      Remover
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}