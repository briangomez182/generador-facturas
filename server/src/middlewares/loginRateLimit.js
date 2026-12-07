/**
 * Límite de intentos fallidos de login por IP (en memoria).
 * Se reinicia con un login correcto o al reiniciar el servidor.
 */

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ENTRIES = 10_000;

/** ip -> { count, first } */
const failures = new Map();

/** Borra las entradas vencidas y, si aún hay demasiadas, las más antiguas. */
function cleanup(now) {
  for (const [ip, entry] of failures) {
    if (now - entry.first > WINDOW_MS) failures.delete(ip);
  }
  while (failures.size > MAX_ENTRIES) failures.delete(failures.keys().next().value);
}

function entryFor(ip, now) {
  const entry = failures.get(ip);
  if (entry && now - entry.first > WINDOW_MS) {
    failures.delete(ip);
    return null;
  }
  return entry || null;
}

/** Middleware: corta con 429 si la IP superó el máximo de fallos en la ventana. */
export function loginRateLimit(req, res, next) {
  const now = Date.now();
  const entry = entryFor(req.ip, now);
  if (entry && entry.count >= MAX_FAILURES) {
    const retryAfter = Math.ceil((entry.first + WINDOW_MS - now) / 1000);
    res.set('Retry-After', String(retryAfter));
    return res.status(429).json({
      message: `Demasiados intentos fallidos. Intente nuevamente en ${Math.ceil(retryAfter / 60)} minutos.`,
    });
  }
  next();
}

/** Registra un intento fallido para la IP. */
export function registerFailure(ip) {
  const now = Date.now();
  const entry = entryFor(ip, now);
  if (entry) entry.count += 1;
  else failures.set(ip, { count: 1, first: now });
  if (failures.size > MAX_ENTRIES) cleanup(now);
}

/** Limpia el contador de la IP tras un login correcto. */
export function resetFailures(ip) {
  failures.delete(ip);
}

// Limpieza periódica para que el mapa no crezca indefinidamente.
setInterval(() => cleanup(Date.now()), WINDOW_MS).unref();
