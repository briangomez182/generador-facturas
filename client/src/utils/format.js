const pad = (n) => String(n).padStart(2, '0');

/** Fecha local de hoy en formato "YYYY-MM-DD" (valor de un <input type="date">). */
export function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "YYYY-MM-DD" -> "MM/DD/YYYY" */
export function isoToUS(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-');
  return `${m}/${d}/${y}`;
}

/** Convierte lo escrito en el input de precio a número (o NaN). */
export function parsePrice(value) {
  if (value === '' || value === null || value === undefined) return NaN;
  return Number(String(value).replace(/,/g, ''));
}

/** 860 -> "$860", 1100 -> "$1,100", 99.5 -> "$99.50" */
export function formatMoney(value) {
  const n = Number.isFinite(value) ? value : 0;
  const isInteger = Number.isInteger(n);
  return `$${n.toLocaleString('en-US', {
    minimumFractionDigits: isInteger ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

/** "0724" -> "#0724" */
export function normalizeCompanyCode(code) {
  const trimmed = String(code ?? '').trim().replace(/^#+/, '');
  return trimmed ? `#${trimmed}` : '';
}

/** Limpia lo escrito en el input de código: "#" fijo + hasta 4 letras, números o guiones ("12345" -> "#1234"). */
export function sanitizeCompanyCodeInput(value) {
  const body = String(value ?? '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 4);
  return body ? `#${body}` : '';
}

export function sumServices(services) {
  const total = services.reduce((acc, s) => {
    const p = parsePrice(s.price);
    return acc + (Number.isFinite(p) && p > 0 ? p : 0);
  }, 0);
  return Math.round(total * 100) / 100;
}
