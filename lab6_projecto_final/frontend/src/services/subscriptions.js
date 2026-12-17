// frontend/src/services/subscriptions.js
import { apiRequest } from "./api";

export function listSubscriptions() {
  return apiRequest("/subscriptions");
}

export function subscribe(region) {
  return apiRequest("/subscriptions", { method: "POST", body: { region } });
}

export function unsubscribe(id) {
  return apiRequest(`/subscriptions/${id}`, { method: "DELETE" });
}