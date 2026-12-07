/**
 * Validación del payload de POST /api/invoices/generate.
 * Devuelve { valid, errors, data } donde `data` es el payload normalizado.
 */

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

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const CODE_BODY = /^[A-Za-z0-9-]{1,4}$/;

function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE.exec(value.trim());
  if (!match) return false;
  const [, y, m, d] = match.map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** "0724" -> "#0724", "  #0724 " -> "#0724" */
export function normalizeCompanyCode(code) {
  const trimmed = String(code ?? '').trim().replace(/^#+/, '');
  return trimmed ? `#${trimmed}` : '';
}

export function validateInvoicePayload(body) {
  const errors = {};
  const payload = body && typeof body === 'object' ? body : {};

  if (!isValidIsoDate(payload.workDate)) {
    errors.workDate = MESSAGES.workDate;
  }

  // Opcional: número de factura elegido a mano (si falta, lo asigna el sistema).
  const invoiceNumber = payload.invoiceNumber ?? null;
  if (
    invoiceNumber !== null &&
    (!Number.isInteger(invoiceNumber) || invoiceNumber < 1 || invoiceNumber > MAX_INVOICE_NUMBER)
  ) {
    errors.invoiceNumber = MESSAGES.invoiceNumber;
  }

  if (!Array.isArray(payload.services) || payload.services.length === 0) {
    errors.services = MESSAGES.services;
    return { valid: false, errors, data: null };
  }

  const services = payload.services.map((raw, index) => {
    const item = raw && typeof raw === 'object' ? raw : {};
    const rowErrors = {};

    const rawCode = typeof item.companyCode === 'string' ? item.companyCode : '';
    const companyCode = normalizeCompanyCode(rawCode);
    if (!companyCode) {
      rowErrors.companyCode = MESSAGES.companyCode;
    } else if (!CODE_BODY.test(companyCode.slice(1))) {
      rowErrors.companyCode = MESSAGES.companyCodeFormat;
    }

    const serviceName =
      typeof item.serviceName === 'string' ? item.serviceName.trim().replace(/\s+/g, ' ') : '';
    if (serviceName.length < 2) {
      rowErrors.serviceName = MESSAGES.serviceName;
    }

    const price =
      typeof item.price === 'string' && item.price.trim() !== '' ? Number(item.price) : item.price;
    if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) {
      rowErrors.price = MESSAGES.price;
    }

    if (Object.keys(rowErrors).length) {
      errors[`services.${index}`] = rowErrors;
    }

    return { companyCode, serviceName, price: Math.round(Number(price) * 100) / 100 };
  });

  const valid = Object.keys(errors).length === 0;
  return {
    valid,
    errors,
    data: valid ? { workDate: payload.workDate.trim(), services, invoiceNumber } : null,
  };
}
