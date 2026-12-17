// frontend/src/services/alerts.js
import { apiRequest } from "./api";

export function listAlerts(filtros = {}) {
  const params = new URLSearchParams();
  if (filtros.region) params.set("region", filtros.region);
  if (filtros.level) params.set("level", filtros.level);
  if (filtros.all) params.set("all", "true");
  const qs = params.toString();
  return apiRequest(`/alerts${qs ? `?${qs}` : ""}`);
}

export function createAlert(data) {
  return apiRequest("/alerts", { method: "POST", body: data });
}

export function updateAlert(id, data) {
  return apiRequest(`/alerts/${id}`, { method: "PATCH", body: data });
}

export function deleteAlert(id) {
  return apiRequest(`/alerts/${id}`, { method: "DELETE" });
}