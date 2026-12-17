// frontend/src/services/users.js
import { apiRequest } from "./api";

export function listUsers(role) {
  const qs = role ? `?role=${encodeURIComponent(role)}` : "";
  return apiRequest(`/users${qs}`);
}