// frontend/src/components/AlertForm.jsx
import { useState } from "react";

const NIVEIS = [
  { value: "INFO", label: "Informação" },
  { value: "WARNING", label: "Aviso" },
  { value: "SEVERE", label: "Grave" },
];

function toLocalInput(date) {
  // Converte Date para "YYYY-MM-DDTHH:mm" (formato do input datetime-local)
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function AlertForm({ onSubmit, onCancel, submitting, initial }) {
  const agora = new Date();
  const daquiA2h = new Date(agora.getTime() + 2 * 60 * 60 * 1000);

  const [form, setForm] = useState(
    initial || {
      title: "",
      message: "",
      level: "WARNING",
      region: "",
      startsAt: toLocalInput(agora),
      endsAt: toLocalInput(daquiA2h),
    },
  );
  const [localError, setLocalError] = useState(null);

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  function validar() {
    if (form.title.trim().length < 3) return "O título deve ter pelo menos 3 caracteres.";
    if (form.message.trim().length < 10) return "A mensagem deve ter pelo menos 10 caracteres.";
    if (!form.region.trim()) return "A região é obrigatória.";
    const inicio = new Date(form.startsAt);
    const fim = new Date(form.endsAt);
    if (Number.isNaN(inicio.getTime())) return "Data de início inválida.";
    if (Number.isNaN(fim.getTime())) return "Data de fim inválida.";
    if (fim <= inicio) return "A data de fim tem de ser posterior à de início.";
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
      message: form.message.trim(),
      level: form.level,
      region: form.region.trim(),
      startsAt: new Date(form.startsAt).toISOString(),
      endsAt: new Date(form.endsAt).toISOString(),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="form">
      <label className="form-field">
        <span>Título</span>
        <input type="text" value={form.title} onChange={update("title")} required />
      </label>
      <label className="form-field">
        <span>Mensagem</span>
        <textarea rows={3} value={form.message} onChange={update("message")} required />
      </label>
      <div className="form-row">
        <label className="form-field">
          <span>Nível</span>
          <select value={form.level} onChange={update("level")}>
            {NIVEIS.map((n) => (
              <option key={n.value} value={n.value}>
                {n.label}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          <span>Região</span>
          <input type="text" value={form.region} onChange={update("region")} required />
        </label>
      </div>
      <div className="form-row">
        <label className="form-field">
          <span>Início</span>
          <input type="datetime-local" value={form.startsAt} onChange={update("startsAt")} required />
        </label>
        <label className="form-field">
          <span>Fim</span>
          <input type="datetime-local" value={form.endsAt} onChange={update("endsAt")} required />
        </label>
      </div>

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