// frontend/src/pages/ResourcesPage.jsx
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
  listResources,
  createResource,
  updateResource,
  deleteResource,
} from "../services/resources";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import EmptyState from "../components/EmptyState";
import ResourceForm from "../components/ResourceForm";

const ESTADOS = [
  { value: "", label: "Todos os estados" },
  { value: "AVAILABLE", label: "Disponível" },
  { value: "DEPLOYED", label: "Alocado" },
  { value: "MAINTENANCE", label: "Manutenção" },
  { value: "FULL", label: "Lotado" },
];

const TIPOS = [
  { value: "", label: "Todos os tipos" },
  { value: "TEAM", label: "Equipa" },
  { value: "VEHICLE", label: "Veículo" },
  { value: "SHELTER", label: "Abrigo" },
];

const STATUS_LABEL = {
  AVAILABLE: "Disponível",
  DEPLOYED: "Alocado",
  MAINTENANCE: "Manutenção",
  FULL: "Lotado",
};

const KIND_LABEL = {
  TEAM: "Equipa",
  VEHICLE: "Veículo",
  SHELTER: "Abrigo",
};

export default function ResourcesPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [resources, setResources] = useState([]);
  const [filtros, setFiltros] = useState({ status: "", kind: "", region: "" });

  const isAdmin = user?.role === "ADMIN";

  const [mostrarForm, setMostrarForm] = useState(false);
  const [editando, setEditando] = useState(null); // recurso em edição
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  async function carregar() {
    setLoading(true);
    setError(null);
    try {
      const res = await listResources(filtros);
      setResources(res.resources);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtros.status, filtros.kind, filtros.region]);

  function atualizarFiltro(field) {
    return (e) => setFiltros({ ...filtros, [field]: e.target.value });
  }

  function abrirCriar() {
    setEditando(null);
    setFormError(null);
    setMostrarForm(true);
  }

  function abrirEditar(r) {
    setEditando(r);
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
        await updateResource(editando.id, payload);
      } else {
        await createResource(payload);
      }
      fecharForm();
      await carregar();
    } catch (e) {
      setFormError(e);
    } finally {
      setSubmitting(false);
    }
  }

  async function remover(r) {
    if (!confirm(`Remover o recurso "${r.name}"?`)) return;
    try {
      await deleteResource(r.id);
      await carregar();
    } catch (e) {
      setError(e);
    }
  }

  return (
    <section>
      <div className="page-header">
        <h2>Recursos</h2>
        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={abrirCriar}>
            Novo recurso
          </button>
        )}
      </div>

      {mostrarForm && (
        <div className="panel">
          <h3>{editando ? `Editar "${editando.name}"` : "Novo recurso"}</h3>
          <ResourceForm
            initial={
              editando
                ? {
                    name: editando.name,
                    kind: editando.kind,
                    capacity: editando.capacity ?? "",
                    region: editando.region,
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
          <select value={filtros.kind} onChange={atualizarFiltro("kind")}>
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

      {loading && <Loading text="A carregar recursos..." />}
      {error && <ErrorMessage error={error} onRetry={carregar} />}

      {!loading && !error && resources.length === 0 && (
        <EmptyState
          title="Sem recursos"
          description="Não há recursos que correspondam aos filtros."
        />
      )}

      {!loading && !error && resources.length > 0 && (
        <div className="incidents-list">
          {resources.map((r) => (
            <div key={r.id} className="incident-card">
              <div className="incident-card-header">
                <strong>{r.name}</strong>
                <span className={`badge badge-res-${r.status.toLowerCase()}`}>
                  {STATUS_LABEL[r.status] || r.status}
                </span>
              </div>
              <div className="incident-card-meta">
                <span>{KIND_LABEL[r.kind] || r.kind}</span>
                <span>{r.region}</span>
                {r.capacity && <span>Capacidade: {r.capacity}</span>}
                {r.currentIncident && (
                  <span>Alocado a: {r.currentIncident.title}</span>
                )}
              </div>
              {isAdmin && (
                <div className="incident-card-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => abrirEditar(r)}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => remover(r)}
                    disabled={Boolean(r.currentIncident)}
                    title={
                      r.currentIncident
                        ? "Não é possível remover um recurso alocado"
                        : undefined
                    }
                  >
                    Remover
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}