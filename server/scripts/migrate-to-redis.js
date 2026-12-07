/**
 * Migra server/data/invoices.json a Upstash Redis.
 * Uso: node --env-file-if-exists=.env scripts/migrate-to-redis.js [ruta.json] [--force]
 * Se niega a sobrescribir si invoices:last ya existe, salvo --force.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getRedis } from '../src/services/redis.client.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const force = args.includes('--force');
const file = path.resolve(args.find((a) => !a.startsWith('--')) ?? path.join(__dirname, '../data/invoices.json'));

const redis = getRedis();
if (!redis) {
  console.error('Faltan credenciales: UPSTASH_REDIS_REST_URL/TOKEN o KV_REST_API_URL/TOKEN.');
  process.exit(1);
}

const data = JSON.parse(await fs.readFile(file, 'utf8'));
if (!Number.isInteger(data.lastInvoiceNumber) || !Array.isArray(data.invoices)) {
  console.error(`${file} no tiene la estructura esperada.`);
  process.exit(1);
}

if (!force && (await redis.exists('invoices:last'))) {
  console.error('invoices:last ya existe en Redis. Use --force para sobrescribir.');
  process.exit(1);
}

if (force) await redis.del('invoices:data');
if (data.invoices.length > 0) {
  const hash = Object.fromEntries(data.invoices.map((inv) => [String(inv.invoiceNumber), JSON.stringify(inv)]));
  await redis.hset('invoices:data', hash);
}
await redis.set('invoices:last', String(data.lastInvoiceNumber));
console.log(`Migradas ${data.invoices.length} facturas (último número: ${data.lastInvoiceNumber}).`);
