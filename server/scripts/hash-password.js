/**
 * Genera el hash scrypt de una contraseña para AUTH_PASSWORD_HASH en server/.env.
 *
 * Uso:
 *   node scripts/hash-password.js 'nueva-contraseña'
 *   printf '%s' 'nueva-contraseña' | node scripts/hash-password.js   (no queda en el historial)
 */
import { randomBytes, scryptSync } from 'node:crypto';

const N = 16384;
const r = 8;
const p = 1;
const KEYLEN = 64;

/** Lee toda la entrada estándar como texto (sin el salto de línea final). */
async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8').replace(/\r?\n$/, '');
}

const password = process.argv[2] ?? (process.stdin.isTTY ? '' : await readStdin());
if (!password) {
  console.error('Uso: node scripts/hash-password.js <contraseña>  (o pasala por stdin)');
  process.exit(1);
}

const salt = randomBytes(16);
const hash = scryptSync(password, salt, KEYLEN, { N, r, p });
console.log(`AUTH_PASSWORD_HASH=scrypt$${N}$${r}$${p}$${salt.toString('base64')}$${hash.toString('base64')}`);
