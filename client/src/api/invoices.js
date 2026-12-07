/**
 * Cliente HTTP del backend. En desarrollo Vite redirige /api a http://localhost:4000.
 */

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

/** Evento global que avisa a la app que la sesión no es válida (vuelve al login). */
export const UNAUTHORIZED_EVENT = 'auth:unauthorized';

async function parseError(res) {
  if (res.status === 401) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
  let body = {};
  try {
    body = await res.json();
  } catch {
    /* respuesta sin JSON */
  }
  return new ApiError(body.message || `Error ${res.status}`, res.status, body.errors);
}

function filenameFrom(res, fallback) {
  const header = res.headers.get('Content-Disposition') || '';
  const match = /filename="?([^";]+)"?/i.exec(header);
  return match ? match[1] : fallback;
}

export async function fetchNextInvoice() {
  const res = await fetch('/api/invoices/next-number');
  if (!res.ok) throw await parseError(res);
  return res.json();
}

export async function fetchInvoices() {
  const res = await fetch('/api/invoices');
  if (!res.ok) throw await parseError(res);
  return (await res.json()).invoices;
}

/** Genera la factura en el servidor. Devuelve { blob, filename, invoiceNumber }. */
export async function generateInvoice(payload) {
  const res = await fetch('/api/invoices/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await parseError(res);
  const invoiceNumber = Number(res.headers.get('X-Invoice-Number'));
  return {
    blob: await res.blob(),
    filename: filenameFrom(res, `INVOICE-${invoiceNumber}.pdf`),
    invoiceNumber,
  };
}

export async function downloadInvoice(invoiceNumber) {
  const res = await fetch(`/api/invoices/${invoiceNumber}/pdf`);
  if (!res.ok) throw await parseError(res);
  return { blob: await res.blob(), filename: filenameFrom(res, `INVOICE-${invoiceNumber}.pdf`) };
}

/** Dispara la descarga del PDF (ya generado por el servidor) en el navegador. */
export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
