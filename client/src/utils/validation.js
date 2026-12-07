/**
 * Validación del formulario en el cliente. Usa los mismos mensajes y reglas que el backend
 * (server/src/validators/invoice.validator.js), que vuelve a validar todo antes de guardar.
 */
import { normalizeCompanyCode, parsePrice } from './format.js';

export const MAX_INVOICE_NUMBER = 9_999_999;

export const MESSAGES = {
  services: 'Debe incluir al menos un servicio',
  companyCode: 'El código empresarial es obligatorio',
  companyCodeFormat: 'El código empresarial admite hasta 4 letras, números o guiones después del # (ej. #0724)',
  serviceName: 'El nombre del servicio es obligatorio',
  price: 'El precio debe ser un número mayor a 0',
  workDate: 'La fecha del trabajo es obligatoria',
  invoiceNumber: `El número de factura debe ser un entero entre 1 y ${MAX_INVOICE_NUMBER}`,
};

const CODE_BODY = /^[A-Za-z0-9-]{1,4}$/;

export function validateWorkDate(value) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return MESSAGES.workDate;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const ok =
    date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  return ok ? null : MESSAGES.workDate;
}

export function validateService(service) {
  const errors = {};
  const code = normalizeCompanyCode(service.companyCode);
  if (!code) errors.companyCode = MESSAGES.companyCode;
  else if (!CODE_BODY.test(code.slice(1))) errors.companyCode = MESSAGES.companyCodeFormat;

  if (String(service.serviceName ?? '').trim().length < 2) errors.serviceName = MESSAGES.serviceName;

  const price = parsePrice(service.price);
  if (!Number.isFinite(price) || price <= 0) errors.price = MESSAGES.price;

  return errors;
}

/** Devuelve { workDate?, services?, rows: { [id]: {campo: mensaje} } } */
export function validateForm({ workDate, services }) {
  const result = { rows: {} };
  const dateError = validateWorkDate(workDate);
  if (dateError) result.workDate = dateError;
  if (services.length === 0) result.services = MESSAGES.services;
  services.forEach((s) => {
    const rowErrors = validateService(s);
    if (Object.keys(rowErrors).length) result.rows[s.id] = rowErrors;
  });
  return result;
}

export function hasErrors(errors) {
  return Boolean(errors.workDate || errors.services || Object.keys(errors.rows).length);
}

/**
 * Traduce los errores del backend ({ "services.0": {...} }) al formato del formulario.
 */
export function mapServerErrors(serverErrors = {}, services = []) {
  const result = { rows: {} };
  Object.entries(serverErrors).forEach(([key, value]) => {
    const match = /^services\.(\d+)$/.exec(key);
    if (match) {
      const row = services[Number(match[1])];
      if (row) result.rows[row.id] = value;
    } else {
      result[key] = value;
    }
  });
  return result;
}

/** Valida el INVOICE # elegido a mano; avisa si ya está en el historial. */
export function validateInvoiceNumber(value, usedNumbers = []) {
  const text = String(value ?? '').trim();
  if (!/^\d+$/.test(text)) return MESSAGES.invoiceNumber;
  const number = Number(text);
  if (number < 1 || number > MAX_INVOICE_NUMBER) return MESSAGES.invoiceNumber;
  if (usedNumbers.includes(number)) return `Ya existe una factura con el número #${number}. Elija otro.`;
  return null;
}
