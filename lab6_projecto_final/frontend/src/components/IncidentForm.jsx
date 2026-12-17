// frontend/src/components/IncidentForm.jsx
import { useState } from "react";

const TIPOS = [
  { value: "FLOOD", label: "Inundação" },
  { value: "FIRE", label: "Incêndio" },
  { value: "EARTHQUAKE", label: "Sismo" },
  { value: "STORM", label: "Tempestade" },
  { value: "OTHER", label: "Outro" },
];

const SEVERIDADES = [
  { value: "LOW", label: "Baixa" },
  { value: "MEDIUM", label: "Média" },
  { value: "HIGH", label: "Alta" },
  { value: "CRITICAL", label: "Crítica" },
];

export default function IncidentForm({ onSubmit, onCancel, submitting, initial }) {
  const [form, setForm] = useState(
    initial || {
      title: "",
      description: "",
      type: "FLOOD",
      severity: "MEDIUM",
      latitude: "",
      longitude: "",
      region: "",
    },
  );
  const [localError, setLocalError] = useState(null);

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  function validar() {
    if (form.title.trim().length < 3) return "O título deve ter pelo menos 3 caracteres.";
    if (form.description.trim().length < 10) return "A descrição deve ter pelo menos 10 caracteres.";
    const lat = Number(form.latitude);
    const lon = Number(form.longitude);
    if (Number.isNaN(lat) || lat < -90 || lat > 90) return "Latitude inválida (entre -90 e 90).";
    if (Number.isNaN(lon) || lon < -180 || lon > 180) return "Longitude inválida (entre -180 e 180).";
    if (!form.region.trim()) return "A região é obrigatória.";
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLocalError(null);
    const erro = validar();
    if (erro) {
      setLocalError(erro);
      return;
    }
    await onSubmit({
      title: form.title.trim(),
      description: form.description.trim(),
      type: form.type,
      severity: form.severity,
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      region: form.region.trim(),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="form">
      <label className="form-field">
        <span>Título</span>
        <input type="text" value={form.title} onChange={update("title")} required />
      </label>
      <label className="form-field">
        <span>Descrição</span>
        <textarea
          rows={3}
          value={form.description}
          onChange={update("description")}
          required
        />
      </label>
      <div className="form-row">
        <label className="form-field">
          <span>Tipo</span>
          <select value={form.type} onChange={update("type")}>
            {TIPOS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          <span>Severidade</span>
          <select value={form.severity} onChange={update("severity")}>
            {SEVERIDADES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="form-row">
        <label className="form-field">
          <span>Latitude</span>
          <input type="number" step="any" value={form.latitude} onChange={update("latitude")} required />
        </label>
        <label className="form-field">
          <span>Longitude</span>
          <input type="number" step="any" value={form.longitude} onChange={update("longitude")} required />
        </label>
      </div>
      <label className="form-field">
        <span>Região</span>
        <input type="text" value={form.region} onChange={update("region")} required />
      </label>

      {localError && <div className="state state-error">{localError}</div>}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "A guardar..." : "Guardar"}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}