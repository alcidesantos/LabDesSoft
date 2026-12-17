// frontend/src/services/resources.js
import { apiRequest } from "./api";

export function listResources(filtros = {}) {
  const params = new URLSearchParams();
  if (filtros.status) params.set("status", filtros.status);
  if (filtros.region) params.set("region", filtros.region);
  if (filtros.kind) params.set("kind", filtros.kind);
  const qs = params.toString();
  return apiRequest(`/resources${qs ? `?${qs}` : ""}`);
}

export function createResource(data) {
  return apiRequest("/resources", { method: "POST", body: data });
}

export function updateResource(id, data) {
  return apiRequest(`/resources/${id}`, { method: "PATCH", body: data });
}

export function deleteResource(id) {
  return apiRequest(`/resources/${id}`, { method: "DELETE" });
}

export function allocateResource(incidentId, resourceId) {
  return apiRequest(`/incidents/${incidentId}/resources`, {
    method: "POST",
    body: { resourceId },
  });
}

export function releaseResource(incidentId, resourceId) {
  return apiRequest(`/incidents/${incidentId}/resources/${resourceId}`, {
    method: "DELETE",
  });
}