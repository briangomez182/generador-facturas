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

/**
 * Descarga nativa desde el servidor: la respuesta trae Content-Disposition con el nombre
 * (INVOICE-150.pdf), que iOS/Android respetan, a diferencia de un PDF armado en el navegador.
 * Debe llamarse desde un toque del usuario.
 */
export function downloadFromServer(invoiceNumber) {
  const a = document.createElement('a');
  a.href = `/api/invoices/${invoiceNumber}/pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** El PDF como File, para el menú de compartir del sistema. */
function pdfFile(blob, filename) {
  return new File([blob], filename, { type: 'application/pdf' });
}

/**
 * true en teléfonos/tablets cuyo navegador puede compartir archivos (iOS Safari, Chrome Android).
 * En computadoras se mantiene la descarga directa.
 */
export function canSharePdf() {
  if (typeof navigator === 'undefined' || !navigator.canShare) return false;
  if (!window.matchMedia?.('(pointer: coarse)').matches) return false;
  try {
    return navigator.canShare({ files: [pdfFile(new Blob(['%PDF-']), 'test.pdf')] });
  } catch {
    return false;
  }
}

/**
 * Abre el menú de compartir del sistema con el PDF. Solo se envía el archivo: si además se
 * manda título o texto, iOS los guarda como un segundo archivo.
 * Debe llamarse desde un toque del usuario. Devuelve false si el usuario lo canceló.
 */
export async function sharePdf(blob, filename) {
  try {
    await navigator.share({ files: [pdfFile(blob, filename)] });
    return true;
  } catch (err) {
    if (err.name === 'AbortError') return false;
    throw err;
  }
}
