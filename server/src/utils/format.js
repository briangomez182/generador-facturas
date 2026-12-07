/**
 * Utilidades de formato compartidas por el backend.
 */

const pad = (n) => String(n).padStart(2, '0');

/** Date -> "MM/DD/YYYY" usando la fecha local del servidor. */
export function formatDateUS(date = new Date()) {
  return `${pad(date.getMonth() + 1)}/${pad(date.getDate())}/${date.getFullYear()}`;
}

/** "YYYY-MM-DD" -> "MM/DD/YYYY" (sin pasar por Date para evitar desfases de zona horaria). */
export function isoToUS(iso) {
  const [y, m, d] = iso.split('-');
  return `${m}/${d}/${y}`;
}

/** 860 -> "$860", 1100 -> "$1,100", 99.5 -> "$99.50" */
export function formatMoney(value) {
  const isInteger = Number.isInteger(value);
  return `$${value.toLocaleString('en-US', {
    minimumFractionDigits: isInteger ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Suma de precios redondeada a centavos. */
export function sumPrices(services) {
  return Math.round(services.reduce((acc, s) => acc + s.price, 0) * 100) / 100;
}

/** Escapa texto para insertarlo en HTML. */
export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
