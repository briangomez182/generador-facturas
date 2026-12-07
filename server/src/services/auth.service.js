import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'vr_session';
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

const USERNAME = process.env.AUTH_USERNAME || 'jeka';
const SECRET = process.env.SESSION_SECRET || '';
const PASSWORD = parsePasswordHash(process.env.AUTH_PASSWORD_HASH);

/** true solo si la configuración es válida; si no, el login falla siempre (fail closed). */
const CONFIG_OK = Boolean(PASSWORD) && SECRET.length >= 32;

if (!PASSWORD) {
  console.error('[auth] AUTH_PASSWORD_HASH falta o es inválido en server/.env: el login queda deshabilitado.');
}
if (SECRET.length < 32) {
  console.error('[auth] SESSION_SECRET falta o tiene menos de 32 caracteres en server/.env: el login queda deshabilitado.');
}

/** Interpreta "scrypt$N$r$p$saltB64$hashB64". Devuelve null si el formato no es válido. */
function parsePasswordHash(value) {
  const parts = String(value || '').split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return null;
  const [N, r, p] = parts.slice(1, 4).map(Number);
  const salt = Buffer.from(parts[4], 'base64');
  const hash = Buffer.from(parts[5], 'base64');
  if (![N, r, p].every(Number.isInteger) || !salt.length || hash.length < 32) return null;
  return { N, r, p, salt, hash };
}

/** Compara dos strings en tiempo constante (vía HMAC para igualar longitudes). */
function safeEqualStrings(a, b) {
  const key = randomBytes(32);
  const ha = createHmac('sha256', key).update(String(a)).digest();
  const hb = createHmac('sha256', key).update(String(b)).digest();
  return timingSafeEqual(ha, hb);
}

/** Verifica usuario y contraseña. Siempre ejecuta scrypt, aunque el usuario sea incorrecto. */
export function verifyCredentials(username, password) {
  if (!CONFIG_OK || typeof username !== 'string' || typeof password !== 'string') return false;
  if (password.length > 1024) return false;

  const { N, r, p, salt, hash } = PASSWORD;
  const candidate = scryptSync(password, salt, hash.length, { N, r, p, maxmem: 256 * N * r });
  const passOk = timingSafeEqual(candidate, hash);
  const userOk = safeEqualStrings(username, USERNAME);
  return userOk && passOk;
}

function sign(payload) {
  return createHmac('sha256', SECRET).update(payload).digest('base64url');
}

/** Crea el token de sesión firmado: base64url(JSON {u, exp}) + '.' + firma. */
export function createSessionToken(username) {
  const payload = Buffer.from(JSON.stringify({ u: username, exp: Date.now() + SESSION_TTL_MS })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

/** Valida firma y expiración. Devuelve { username } o null. */
export function verifySessionToken(token) {
  if (!CONFIG_OK || typeof token !== 'string') return null;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra !== undefined) return null;

  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

  try {
    const { u, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (u !== USERNAME || typeof exp !== 'number' || exp <= Date.now()) return null;
    return { username: u };
  } catch {
    return null;
  }
}

/** Lee una cookie del header Cookie sin dependencias externas. */
export function readCookie(req, name) {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

/** Arma el header Set-Cookie de la sesión (maxAgeSec = 0 la borra). */
export function sessionCookie(value, maxAgeSec) {
  const attrs = [
    `${SESSION_COOKIE}=${value}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAgeSec}`,
  ];
  if (maxAgeSec === 0) attrs.push('Expires=Thu, 01 Jan 1970 00:00:00 GMT');
  if (process.env.NODE_ENV === 'production' || process.env.VERCEL) attrs.push('Secure');
  return attrs.join('; ');
}

/** Devuelve la sesión válida de la petición o null. */
export function getSession(req) {
  return verifySessionToken(readCookie(req, SESSION_COOKIE));
}
