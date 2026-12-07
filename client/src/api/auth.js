/**
 * Autenticación contra el backend (cookie de sesión HttpOnly).
 */
import { ApiError } from './invoices.js';

async function toError(res) {
  let body = {};
  try {
    body = await res.json();
  } catch {
    /* respuesta sin JSON */
  }
  return new ApiError(body.message || `Error ${res.status}`, res.status);
}

/** Inicia sesión. Devuelve { username }. */
export async function login(username, password) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) throw await toError(res);
  return res.json();
}

/** Cierra la sesión (borra la cookie). */
export async function logout() {
  const res = await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
  if (!res.ok) throw await toError(res);
}

/** Devuelve { username } si hay sesión; lanza ApiError (401) si no. */
export async function fetchMe() {
  const res = await fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' });
  if (!res.ok) throw await toError(res);
  return res.json();
}
