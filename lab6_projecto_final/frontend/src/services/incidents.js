// frontend/src/services/incidents.js
import { apiRequest } from "./api";

export function listIncidents(filtros = {}) {
  const params = new URLSearchParams();
  if (filtros.status) params.set("status", filtros.status);
  if (filtros.region) params.set("region", filtros.region);
  if (filtros.type) params.set("type", filtros.type);
  const qs = params.toString();
  return apiRequest(`/incidents${qs ? `?${qs}` : ""}`);
}

export function getIncident(id) {
  return apiRequest(`/incidents/${id}`);
}

export function createIncident(data) {
  return apiRequest("/incidents", { method: "POST", body: data });
}

export function updateIncident(id, data) {
  return apiRequest(`/incidents/${id}`, { method: "PATCH", body: data });
}

export function assignIncident(id, assignedToId) {
  return apiRequest(`/incidents/${id}/assign`, { method: "POST", body: { assignedToId } });
}

export function closeIncident(id, resolutionNotes) {
  return apiRequest(`/incidents/${id}/close`, { method: "POST", body: { resolutionNotes } });
}