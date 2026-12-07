/**
 * Driver de archivo: persistencia del correlativo y del historial en invoices.json.
 *
 * - Crea el archivo con { lastInvoiceNumber: 149, invoices: [] } si no existe.
 * - Si el archivo existe pero está corrupto, lanza StoreCorruptedError y NUNCA lo sobrescribe.
 * - Toda lectura-modificación-escritura pasa por una cola de promesas (mutex)
 *   para evitar condiciones de carrera entre peticiones simultáneas.
 * - La escritura es atómica: se escribe un archivo temporal y luego se renombra.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { InvoiceNumberTakenError, StoreCorruptedError } from './errors.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PATH = path.resolve(__dirname, '../../../data/invoices.json');

export const STORE_PATH = process.env.INVOICES_FILE
  ? path.resolve(process.env.INVOICES_FILE)
  : DEFAULT_PATH;

const initialState = () => ({ lastInvoiceNumber: 149, invoices: [] });

/* ---------- Mutex basado en cola de promesas ---------- */
let queue = Promise.resolve();

function withLock(task) {
  const run = queue.then(task, task);
  // La cola sigue avanzando aunque la tarea falle.
  queue = run.catch(() => {});
  return run;
}

/* ---------- Lectura / escritura ---------- */
function assertShape(data) {
  if (
    !data ||
    typeof data !== 'object' ||
    !Number.isInteger(data.lastInvoiceNumber) ||
    !Array.isArray(data.invoices)
  ) {
    throw new StoreCorruptedError('invoices.json no tiene la estructura esperada');
  }
  return data;
}

async function writeStore(data) {
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  const tmp = `${STORE_PATH}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  await fs.rename(tmp, STORE_PATH);
}

async function readStore() {
  let raw;
  try {
    raw = await fs.readFile(STORE_PATH, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') {
      const fresh = initialState();
      await writeStore(fresh);
      return fresh;
    }
    throw err;
  }
  try {
    return assertShape(JSON.parse(raw));
  } catch (err) {
    if (err instanceof StoreCorruptedError) throw err;
    throw new StoreCorruptedError(`invoices.json no es un JSON válido: ${err.message}`);
  }
}

/* ---------- API pública ---------- */

/** Crea el archivo si falta y verifica que se pueda leer. Se llama al arrancar. */
export function initStore() {
  return withLock(readStore);
}

export function getNextInvoiceNumber() {
  return withLock(async () => (await readStore()).lastInvoiceNumber + 1);
}

export function listInvoices() {
  return withLock(async () => (await readStore()).invoices);
}

export function findInvoice(invoiceNumber) {
  return withLock(
    async () =>
      (await readStore()).invoices.find((inv) => inv.invoiceNumber === invoiceNumber) ?? null,
  );
}

/**
 * Reserva el número (el siguiente o `customNumber` si viene), ejecuta `build(invoiceNumber)`
 * y SOLO si termina bien guarda la factura. Si `build` lanza, el archivo queda intacto.
 * Con número manual, el correlativo pasa a max(último, manual).
 *
 * @param {(invoiceNumber: number) => Promise<{ invoice: object, result: any }>} build
 * @param {number|null} [customNumber]
 */
export function createInvoice(build, customNumber = null) {
  return withLock(async () => {
    const store = await readStore();
    const invoiceNumber = customNumber ?? store.lastInvoiceNumber + 1;
    if (customNumber !== null && store.invoices.some((inv) => inv.invoiceNumber === customNumber)) {
      throw new InvoiceNumberTakenError(customNumber);
    }
    const { invoice, result } = await build(invoiceNumber);
    await writeStore({
      lastInvoiceNumber: Math.max(store.lastInvoiceNumber, invoiceNumber),
      invoices: [...store.invoices, invoice],
    });
    return { invoice, result };
  });
}
