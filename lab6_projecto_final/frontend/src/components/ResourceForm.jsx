// frontend/src/components/ResourceForm.jsx
import { useState } from "react";

const TIPOS = [
  { value: "TEAM", label: "Equipa" },
  { value: "VEHICLE", label: "Veículo" },
  { value: "SHELTER", label: "Abrigo" },
];

const ESTADOS = [
  { value: "AVAILABLE", label: "Disponível" },
  { value: "DEPLOYED", label: "Alocado" },
  { value: "MAINTENANCE", label: "Manutenção" },
  { value: "FULL", label: "Lotado" },
];

export default function ResourceForm({ onSubmit, onCancel, submitting, initial }) {
  const [form, setForm] = useState(
    initial || {
      name: "",
      kind: "TEAM",
      capacity: "",
      region: "",
    },
  );
  const [localError, setLocalError] = useState(null);

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  function validar() {
    if (form.name.trim().length < 2) return "O nome deve ter pelo menos 2 caracteres.";
    if (!form.region.trim()) return "A região é obrigatória.";
    if (form.kind === "SHELTER") {
      const cap = Number(form.capacity);
      if (!cap || cap <= 0) return "Abrigos exigem capacidade positiva.";
    } else if (form.capacity) {
      return "Apenas abrigos têm capacidade.";
    }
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
    const payload = {
      name: form.name.trim(),
      kind: form.kind,
      region: form.region.trim(),
    };
    if (form.kind === "SHELTER") {
      payload.capacity = Number(form.capacity);
    }
    await onSubmit(payload);
  }

  return (
    <form onSubmit={handleSubmit} className="form">
      <label className="form-field">
        <span>Nome</span>
        <input type="text" value={form.name} onChange={update("name")} required />
      </label>
      <div className="form-row">
        <label className="form-field">
          <span>Tipo</span>
          <select value={form.kind} onChange={update("kind")}>
            {TIPOS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          <span>Região</span>
          <input type="text" value={form.region} onChange={update("region")} required />
        </label>
      </div>
      {form.kind === "SHELTER" && (
        <label className="form-field">
          <span>Capacidade</span>
          <input
            type="number"
            min="1"
            value={form.capacity}
            onChange={update("capacity")}
            required
          />
        </label>
      )}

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