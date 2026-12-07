/**
 * Límite de intentos fallidos de login por IP.
 * Con Redis (Upstash) los fallos se cuentan allí (INCR + EXPIRE); si no, en memoria.
 * Se reinicia con un login correcto (y, en memoria, al reiniciar el servidor).
 */
import { getRedis } from '../services/redis.client.js';

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ENTRIES = 10_000;
const redisKey = (ip) => `login:fail:${ip}`;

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

function reject(res, retryAfter) {
  res.set('Retry-After', String(retryAfter));
  return res.status(429).json({
    message: `Demasiados intentos fallidos. Intente nuevamente en ${Math.ceil(retryAfter / 60)} minutos.`,
  });
}

/** Middleware: corta con 429 si la IP superó el máximo de fallos en la ventana. */
export async function loginRateLimit(req, res, next) {
  try {
    const redis = getRedis();
    if (redis) {
      const key = redisKey(req.ip);
      const count = Number(await redis.get(key)) || 0;
      if (count >= MAX_FAILURES) {
        const ttl = Number(await redis.ttl(key));
        return reject(res, ttl > 0 ? ttl : WINDOW_MS / 1000);
      }
      return next();
    }
    const now = Date.now();
    const entry = entryFor(req.ip, now);
    if (entry && entry.count >= MAX_FAILURES) {
      return reject(res, Math.ceil((entry.first + WINDOW_MS - now) / 1000));
    }
    next();
  } catch (err) {
    next(err);
  }
}

/** Registra un intento fallido para la IP. */
export async function registerFailure(ip) {
  const redis = getRedis();
  if (redis) {
    const key = redisKey(ip);
    const count = Number(await redis.incr(key));
    // La ventana arranca con el primer fallo; si la clave quedó sin TTL (p.ej. un corte
    // entre INCR y EXPIRE) se le asigna igual, para no bloquear la IP para siempre.
    if (count === 1 || Number(await redis.ttl(key)) === -1) {
      await redis.expire(key, WINDOW_MS / 1000);
    }
    return;
  }
  const now = Date.now();
  const entry = entryFor(ip, now);
  if (entry) entry.count += 1;
  else failures.set(ip, { count: 1, first: now });
  if (failures.size > MAX_ENTRIES) cleanup(now);
}

/** Limpia el contador de la IP tras un login correcto. */
export async function resetFailures(ip) {
  const redis = getRedis();
  if (redis) {
    await redis.del(redisKey(ip));
    return;
  }
  failures.delete(ip);
}

// Limpieza periódica para que el mapa no crezca indefinidamente.
setInterval(() => cleanup(Date.now()), WINDOW_MS).unref();
