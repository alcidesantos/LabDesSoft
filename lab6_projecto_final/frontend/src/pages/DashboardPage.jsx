// frontend/src/pages/DashboardPage.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { listIncidents } from "../services/incidents";
import { listAlerts } from "../services/alerts";
import { listResources } from "../services/resources";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import EmptyState from "../components/EmptyState";

const ESTADOS = ["REPORTED", "TRIAGED", "IN_PROGRESS", "RESOLVED", "CLOSED", "REJECTED"];
const ESTADO_LABEL = {
  REPORTED: "Reportada",
  TRIAGED: "Triada",
  IN_PROGRESS: "Em curso",
  RESOLVED: "Resolvida",
  CLOSED: "Fechada",
  REJECTED: "Rejeitada",
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [resources, setResources] = useState([]);

  const isGestor = ["ADMIN", "OPERATOR", "COORDINATOR"].includes(user?.role);

  async function carregar() {
    setLoading(true);
    setError(null);
    try {
      const [incRes, alertRes] = await Promise.all([listIncidents(), listAlerts()]);
      setIncidents(incRes.incidents);
      setAlerts(alertRes.alerts);
      if (isGestor) {
        const resRes = await listResources();
        setResources(resRes.resources);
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
  }, []);

  if (loading) return <Loading text="A carregar dashboard..." />;
  if (error) return <ErrorMessage error={error} onRetry={carregar} />;

  // Contagem por estado
  const porEstado = ESTADOS.reduce((acc, e) => {
    acc[e] = incidents.filter((i) => i.status === e).length;
    return acc;
  }, {});

  const recursosDisponiveis = resources.filter((r) => r.status === "AVAILABLE").length;
  const recursosAlocados = resources.filter((r) => r.status === "DEPLOYED").length;

  return (
    <section>
      <h2>Dashboard</h2>
      <p className="dashboard-greeting">
        Bem-vindo, <strong>{user?.name}</strong> ({user?.role})
      </p>

      <div className="cards">
        <div className="card">
          <h3>Ocorrências</h3>
          <p className="card-number">{incidents.length}</p>
          <ul className="card-list">
            {ESTADOS.map((e) => (
              <li key={e}>
                <span>{ESTADO_LABEL[e]}</span>
                <strong>{porEstado[e]}</strong>
              </li>
            ))}
          </ul>
          <Link to="/incidents" className="card-link">
            Ver ocorrências →
          </Link>
        </div>

        <div className="card">
          <h3>Alertas ativos</h3>
          <p className="card-number">{alerts.length}</p>
          {alerts.length === 0 ? (
            <p className="card-muted">Sem alertas ativos.</p>
          ) : (
            <ul className="card-list">
              {alerts.slice(0, 5).map((a) => (
                <li key={a.id}>
                  <span className={`badge badge-${a.level.toLowerCase()}`}>{a.level}</span>
                  <span>{a.title}</span>
                </li>
              ))}
            </ul>
          )}
          <Link to="/alerts" className="card-link">
            Ver alertas →
          </Link>
        </div>

        {isGestor && (
          <div className="card">
            <h3>Recursos</h3>
            <p className="card-number">{resources.length}</p>
            <ul className="card-list">
              <li>
                <span>Disponíveis</span>
                <strong>{recursosDisponiveis}</strong>
              </li>
              <li>
                <span>Alocados</span>
                <strong>{recursosAlocados}</strong>
              </li>
            </ul>
            <Link to="/resources" className="card-link">
              Ver recursos →
            </Link>
          </div>
        )}
      </div>

      {incidents.length === 0 && (
        <EmptyState
          title="Sem ocorrências"
          description="Ainda não há ocorrências registadas para mostrar."
        />
      )}
    </section>
  );
}