/**
 * Fachada de persistencia. Elige el driver al primer uso:
 * Redis (Upstash) si hay credenciales; si no, archivo invoices.json.
 */
import { getRedis } from './redis.client.js';
import * as fileStore from './store/fileStore.js';
import * as redisStore from './store/redisStore.js';

export { InvoiceNumberTakenError, StoreCorruptedError, StoreConflictError } from './store/errors.js';
export { STORE_PATH } from './store/fileStore.js';

const driver = () => (getRedis() ? redisStore : fileStore);

/** Nombre del driver activo ('redis' | 'file'), para logs. */
export const storeDriverName = () => (getRedis() ? 'redis' : 'file');

/** Verifica el almacenamiento. Opcional: en serverless todo es lazy. */
export const initStore = () => driver().initStore();
export const getNextInvoiceNumber = () => driver().getNextInvoiceNumber();
export const listInvoices = () => driver().listInvoices();
export const findInvoice = (invoiceNumber) => driver().findInvoice(invoiceNumber);

/**
 * Reserva el número (el siguiente, o `customNumber` si el usuario eligió uno), ejecuta
 * `build(invoiceNumber)` y SOLO si termina bien guarda la factura y el correlativo.
 * @param {(invoiceNumber: number) => Promise<{ invoice: object, result: any }>} build
 * @param {number|null} [customNumber]
 */
export const createInvoice = (build, customNumber = null) => driver().createInvoice(build, customNumber);
