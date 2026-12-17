// frontend/src/components/IncidentSeverityBadge.jsx
const LABEL = {
  LOW: "Baixa",
  MEDIUM: "Média",
  HIGH: "Alta",
  CRITICAL: "Crítica",
};

const CLASS = {
  LOW: "badge-sev-low",
  MEDIUM: "badge-sev-medium",
  HIGH: "badge-sev-high",
  CRITICAL: "badge-sev-critical",
};

export default function IncidentSeverityBadge({ severity }) {
  return <span className={`badge ${CLASS[severity] || ""}`}>{LABEL[severity] || severity}</span>;
}