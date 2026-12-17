// frontend/src/pages/IncidentsPage.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listIncidents, createIncident } from "../services/incidents";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import EmptyState from "../components/EmptyState";
import IncidentStatusBadge from "../components/IncidentStatusBadge";
import IncidentSeverityBadge from "../components/IncidentSeverityBadge";
import IncidentForm from "../components/IncidentForm";

const ESTADOS = [
  { value: "", label: "Todos os estados" },
  { value: "REPORTED", label: "Reportada" },
  { value: "TRIAGED", label: "Triada" },
  { value: "IN_PROGRESS", label: "Em curso" },
  { value: "RESOLVED", label: "Resolvida" },
  { value: "CLOSED", label: "Fechada" },
  { value: "REJECTED", label: "Rejeitada" },
];

const TIPOS = [
  { value: "", label: "Todos os tipos" },
  { value: "FLOOD", label: "Inundação" },
  { value: "FIRE", label: "Incêndio" },
  { value: "EARTHQUAKE", label: "Sismo" },
  { value: "STORM", label: "Tempestade" },
  { value: "OTHER", label: "Outro" },
];

export default function IncidentsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [filtros, setFiltros] = useState({ status: "", type: "", region: "" });
  const [mostrarForm, setMostrarForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  async function carregar() {
    setLoading(true);
    setError(null);
    try {
      const res = await listIncidents(filtros);
      setIncidents(res.incidents);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtros.status, filtros.type, filtros.region]);

  function atualizarFiltro(field) {
    return (e) => setFiltros({ ...filtros, [field]: e.target.value });
  }

  async function criar(payload) {
    setSubmitting(true);
    setFormError(null);
    try {
      await createIncident(payload);
      setMostrarForm(false);
      await carregar();
    } catch (e) {
      setFormError(e);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <div className="page-header">
        <h2>Ocorrências</h2>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setMostrarForm((v) => !v)}
        >
          {mostrarForm ? "Cancelar" : "Nova ocorrência"}
        </button>
      </div>

      {mostrarForm && (
        <div className="panel">
          <h3>Nova ocorrência</h3>
          <IncidentForm
            onSubmit={criar}
            onCancel={() => setMostrarForm(false)}
            submitting={submitting}
          />
          {formError && <ErrorMessage error={formError} />}
        </div>
      )}

      <div className="filters">
        <label className="form-field">
          <span>Estado</span>
          <select value={filtros.status} onChange={atualizarFiltro("status")}>
            {ESTADOS.map((e) => (
              <option key={e.value} value={e.value}>
                {e.label}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          <span>Tipo</span>
          <select value={filtros.type} onChange={atualizarFiltro("type")}>
            {TIPOS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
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
      </div>

      {loading && <Loading text="A carregar ocorrências..." />}
      {error && <ErrorMessage error={error} onRetry={carregar} />}

      {!loading && !error && incidents.length === 0 && (
        <EmptyState
          title="Sem ocorrências"
          description="Não há ocorrências que correspondam aos filtros."
        />
      )}

      {!loading && !error && incidents.length > 0 && (
        <div className="incidents-list">
          {incidents.map((inc) => (
            <Link
              key={inc.id}
              to={`/incidents/${inc.id}`}
              className="incident-card"
            >
              <div className="incident-card-header">
                <strong>{inc.title}</strong>
                <IncidentStatusBadge status={inc.status} />
              </div>
              <p className="incident-card-desc">{inc.description}</p>
              <div className="incident-card-meta">
                <IncidentSeverityBadge severity={inc.severity} />
                <span>{inc.region}</span>
                <span>{inc.type}</span>
                {inc.assignedTo && <span>Atribuída a {inc.assignedTo.name}</span>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}