// frontend/src/pages/IncidentDetailPage.jsx
import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  getIncident,
  updateIncident,
  assignIncident,
  closeIncident,
} from "../services/incidents";
import { listUsers } from "../services/users";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import IncidentStatusBadge from "../components/IncidentStatusBadge";
import IncidentSeverityBadge from "../components/IncidentSeverityBadge";
import { listResources, allocateResource, releaseResource } from "../services/resources";

const ESTADOS = ["REPORTED", "TRIAGED", "IN_PROGRESS", "RESOLVED", "CLOSED", "REJECTED"];
const SEVERIDADES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

export default function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [incident, setIncident] = useState(null);
  const [operadores, setOperadores] = useState([]);
  const [acaoError, setAcaoError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [assignedToId, setAssignedToId] = useState("");
  const [resolutionNotes, setResolutionNotes] = useState("");

  const isGestor = ["OPERATOR", "COORDINATOR"].includes(user?.role);
  const isCoordenador = user?.role === "COORDINATOR";
  const isTerminal = incident && ["CLOSED", "REJECTED"].includes(incident.status);

  const [recursos, setRecursos] = useState([]);
  const [resourceId, setResourceId] = useState("");

  async function carregar() {
    setLoading(true);
    setError(null);
    try {
      const res = await getIncident(id);
      setIncident(res.incident);
      if (isCoordenador) {
        const u = await listUsers("OPERATOR");
        setOperadores(u.users);
      }
      if (isGestor) {
        const r = await listResources();
        setRecursos(r.resources);
      }
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function executar(fn) {
    setBusy(true);
    setAcaoError(null);
    try {
      await fn();
      await carregar();
    } catch (e) {
      setAcaoError(e);
    } finally {
      setBusy(false);
    }
  }

  function alterarEstado(e) {
    executar(() => updateIncident(id, { status: e.target.value }));
  }

  function alterarSeveridade(e) {
    executar(() => updateIncident(id, { severity: e.target.value }));
  }

  function atribuir() {
    if (!assignedToId) return;
    executar(() => assignIncident(id, assignedToId));
  }

  function fechar() {
    if (resolutionNotes.trim().length < 5) {
      setAcaoError(new Error("As notas de resolução devem ter pelo menos 5 caracteres."));
      return;
    }
    executar(() => closeIncident(id, resolutionNotes.trim()));
  }

  function alocar() {
    if (!resourceId) return;
    executar(() => allocateResource(id, resourceId));
  }

  function libertar(resourceIdAlocado) {
    executar(() => releaseResource(id, resourceIdAlocado));
  }

  if (loading) return <Loading text="A carregar ocorrência..." />;
  if (error) return <ErrorMessage error={error} onRetry={carregar} />;
  if (!incident) return <ErrorMessage error="Ocorrência não encontrada." />;

  return (
    <section>
      <div className="page-header">
        <h2>{incident.title}</h2>
        <Link to="/incidents" className="btn btn-secondary">
          ← Voltar
        </Link>
      </div>

      <div className="panel">
        <p>{incident.description}</p>
        <dl className="detail-list">
          <dt>Estado</dt>
          <dd>
            <IncidentStatusBadge status={incident.status} />
          </dd>
          <dt>Severidade</dt>
          <dd>
            <IncidentSeverityBadge severity={incident.severity} />
          </dd>
          <dt>Tipo</dt>
          <dd>{incident.type}</dd>
          <dt>Região</dt>
          <dd>{incident.region}</dd>
          <dt>Coordenadas</dt>
          <dd>
            {incident.latitude}, {incident.longitude}
          </dd>
          <dt>Reportada por</dt>
          <dd>{incident.reportedBy?.name || incident.reportedById}</dd>
          <dt>Atribuída a</dt>
          <dd>{incident.assignedTo?.name || "—"}</dd>
          {incident.resolutionNotes && (
            <>
              <dt>Notas de resolução</dt>
              <dd>{incident.resolutionNotes}</dd>
            </>
          )}
        </dl>
      </div>

      {acaoError && <ErrorMessage error={acaoError} />}

      {isGestor && !isTerminal && (
        <div className="panel">
          <h3>Atualizar estado / severidade</h3>
          <div className="form-row">
            <label className="form-field">
              <span>Estado</span>
              <select value={incident.status} onChange={alterarEstado} disabled={busy}>
                {ESTADOS.map((e) => (
                  <option key={e} value={e}>
                    {e}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-field">
              <span>Severidade</span>
              <select value={incident.severity} onChange={alterarSeveridade} disabled={busy}>
                {SEVERIDADES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      )}

      {isCoordenador && !isTerminal && (
        <div className="panel">
          <h3>Atribuir a operador</h3>
          <div className="form-row">
            <label className="form-field">
              <span>Operador</span>
              <select value={assignedToId} onChange={(e) => setAssignedToId(e.target.value)}>
                <option value="">— escolher —</option>
                {operadores.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.region || "sem região"})
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="btn btn-primary" onClick={atribuir} disabled={busy || !assignedToId}>
              Atribuir
            </button>
          </div>
        </div>
      )}

      {isGestor && !isTerminal && (
        <div className="panel">
          <h3>Recursos</h3>
          <h4>Alocados a esta ocorrência</h4>
          {recursos.filter((r) => r.currentIncidentId === incident.id).length === 0 ? (
            <p className="card-muted">Nenhum recurso alocado.</p>
          ) : (
            <ul className="card-list">
              {recursos
                .filter((r) => r.currentIncidentId === incident.id)
                .map((r) => (
                  <li key={r.id}>
                    <span>
                      {r.name} ({r.kind})
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => libertar(r.id)}
                      disabled={busy}
                    >
                      Libertar
                    </button>
                  </li>
                ))}
            </ul>
          )}
          <h4>Alocar recurso</h4>
          <div className="form-row">
            <label className="form-field">
              <span>Recurso disponível</span>
              <select value={resourceId} onChange={(e) => setResourceId(e.target.value)}>
                <option value="">— escolher —</option>
                {recursos
                  .filter((r) => r.status === "AVAILABLE")
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.kind}, {r.region})
                    </option>
                  ))}
              </select>
            </label>
            <button
              type="button"
              className="btn btn-primary"
              onClick={alocar}
              disabled={busy || !resourceId}
            >
              Alocar
            </button>
          </div>
        </div>
      )}

      {isCoordenador && !isTerminal && (
        <div className="panel">
          <h3>Fechar ocorrência</h3>
          <label className="form-field">
            <span>Notas de resolução (mín. 5 caracteres)</span>
            <textarea
              rows={3}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
            />
          </label>
          <button type="button" className="btn btn-primary" onClick={fechar} disabled={busy}>
            Fechar ocorrência
          </button>
        </div>
      )}
    </section>
  );
}