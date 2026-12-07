/**
 * Driver Redis (Upstash). Modelo:
 *  - invoices:last  -> entero con el último número usado (si no existe equivale a 149)
 *  - invoices:data  -> hash { invoiceNumber: JSON de la factura }
 *
 * createInvoice es optimista: lee last, ejecuta build(n) (n = last+1 o el número manual) y
 * confirma con un script Lua que solo escribe si `invoices:last` no cambió y el número está
 * libre. Si hubo conflicto reintenta.
 */
import { getRedis } from '../redis.client.js';
import { InvoiceNumberTakenError, StoreConflictError, StoreCorruptedError } from './errors.js';

const LAST_KEY = 'invoices:last';
const DATA_KEY = 'invoices:data';
const INITIAL_LAST = 149;
const MAX_ATTEMPTS = 3;

// KEYS[1]=last, KEYS[2]=data; ARGV[1]=valor esperado de last ('' si no existe),
// ARGV[2]=número de la factura, ARGV[3]=JSON de la factura, ARGV[4]=nuevo valor de last.
// Devuelve 1 si confirmó, 0 si `last` cambió (conflicto) y -1 si el número ya existe.
const COMMIT_SCRIPT = `
local cur = redis.call('GET', KEYS[1])
if cur == false then cur = '' end
if cur ~= ARGV[1] then return 0 end
if redis.call('HEXISTS', KEYS[2], ARGV[2]) == 1 then return -1 end
redis.call('SET', KEYS[1], ARGV[4])
redis.call('HSET', KEYS[2], ARGV[2], ARGV[3])
return 1
`;

function corrupted(msg) {
  return new StoreCorruptedError(msg, 'redis');
}

/** Lee `last` crudo (string o null) y lo valida. */
async function readLast(redis) {
  const raw = await redis.get(LAST_KEY);
  if (raw === null || raw === undefined) return { raw: '', last: INITIAL_LAST };
  const str = String(raw);
  if (!/^\d+$/.test(str)) throw corrupted(`invoices:last no es un entero: ${str}`);
  return { raw: str, last: Number(str) };
}

function parseInvoice(field, value) {
  try {
    const inv = JSON.parse(typeof value === 'string' ? value : JSON.stringify(value));
    if (!inv || typeof inv !== 'object' || inv.invoiceNumber !== Number(field)) {
      throw new Error('estructura inesperada');
    }
    return inv;
  } catch (err) {
    throw corrupted(`Factura ${field} inválida en Redis: ${err.message}`);
  }
}

/** Tolerante: no exige conexión al arrancar; solo valida `last`. */
export async function initStore() {
  await readLast(getRedis());
}

export async function getNextInvoiceNumber() {
  return (await readLast(getRedis())).last + 1;
}

export async function listInvoices() {
  const data = (await getRedis().hgetall(DATA_KEY)) || {};
  // Sin deserialización automática, Upstash devuelve una lista plana [campo, valor, ...].
  const entries = Array.isArray(data)
    ? Array.from({ length: data.length / 2 }, (_, i) => [data[2 * i], data[2 * i + 1]])
    : Object.entries(data);
  return entries
    .map(([field, value]) => parseInvoice(field, value))
    .sort((a, b) => a.invoiceNumber - b.invoiceNumber);
}

export async function findInvoice(invoiceNumber) {
  const value = await getRedis().hget(DATA_KEY, String(invoiceNumber));
  return value === null || value === undefined ? null : parseInvoice(invoiceNumber, value);
}

/**
 * Con `customNumber` usa ese número (409 si ya existe); el correlativo pasa a max(último, manual).
 * @param {(invoiceNumber: number) => Promise<{ invoice: object, result: any }>} build
 * @param {number|null} [customNumber]
 */
export async function createInvoice(build, customNumber = null) {
  const redis = getRedis();
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const { raw, last } = await readLast(redis);
    const invoiceNumber = customNumber ?? last + 1;
    // Chequeo previo para no generar el PDF en vano; el script Lua lo vuelve a verificar.
    if (customNumber !== null && Number(await redis.hexists(DATA_KEY, String(customNumber))) === 1) {
      throw new InvoiceNumberTakenError(customNumber);
    }
    const { invoice, result } = await build(invoiceNumber);
    const ok = Number(
      await redis.eval(
        COMMIT_SCRIPT,
        [LAST_KEY, DATA_KEY],
        [raw, String(invoiceNumber), JSON.stringify(invoice), String(Math.max(last, invoiceNumber))],
      ),
    );
    if (ok === -1) throw new InvoiceNumberTakenError(invoiceNumber);
    if (ok === 1) return { invoice, result };
    console.warn(`[store] conflicto al confirmar factura ${invoiceNumber} (intento ${attempt})`);
  }
  throw new StoreConflictError();
}
