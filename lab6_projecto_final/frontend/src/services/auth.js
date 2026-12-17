// frontend/src/services/auth.js
import { apiRequest } from "./api";

export function login(email, password) {
  return apiRequest("/auth/login", {
    method: "POST",
    body: { email, password },
    auth: false,
  });
}

export function register(data) {
  return apiRequest("/auth/register", {
    method: "POST",
    body: data,
    auth: false,
  });
}

export function me() {
  return apiRequest("/auth/me");
}