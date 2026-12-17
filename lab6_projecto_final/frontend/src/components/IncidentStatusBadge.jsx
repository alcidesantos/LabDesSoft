// frontend/src/components/IncidentStatusBadge.jsx
const LABEL = {
  REPORTED: "Reportada",
  TRIAGED: "Triada",
  IN_PROGRESS: "Em curso",
  RESOLVED: "Resolvida",
  CLOSED: "Fechada",
  REJECTED: "Rejeitada",
};

const CLASS = {
  REPORTED: "badge-status-reported",
  TRIAGED: "badge-status-triaged",
  IN_PROGRESS: "badge-status-progress",
  RESOLVED: "badge-status-resolved",
  CLOSED: "badge-status-closed",
  REJECTED: "badge-status-rejected",
};

export default function IncidentStatusBadge({ status }) {
  return <span className={`badge ${CLASS[status] || ""}`}>{LABEL[status] || status}</span>;
}