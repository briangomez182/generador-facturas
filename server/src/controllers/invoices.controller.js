import { validateInvoicePayload } from '../validators/invoice.validator.js';
import {
  createInvoice,
  findInvoice,
  getNextInvoiceNumber,
  listInvoices,
} from '../services/invoiceStore.service.js';
import { generateInvoicePdf } from '../services/pdf.service.js';
import { formatDateUS, isoToUS, sumPrices } from '../utils/format.js';

function sendPdf(res, invoiceNumber, buffer) {
  res
    .status(200)
    .set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="INVOICE-${invoiceNumber}.pdf"`,
      'Content-Length': buffer.length,
      'X-Invoice-Number': String(invoiceNumber),
      'Access-Control-Expose-Headers': 'Content-Disposition, X-Invoice-Number',
    })
    .end(buffer);
}

/** GET /api/invoices/next-number */
export async function getNextNumber(_req, res, next) {
  try {
    const invoiceNumber = await getNextInvoiceNumber();
    res.json({ invoiceNumber, invoiceDate: formatDateUS() });
  } catch (err) {
    next(err);
  }
}

/** POST /api/invoices/generate */
export async function generate(req, res, next) {
  const { valid, errors, data } = validateInvoicePayload(req.body);
  if (!valid) {
    return res.status(400).json({ message: 'Hay campos inválidos en la factura', errors });
  }

  try {
    // El correlativo solo se guarda si el PDF se construye correctamente.
    // data.invoiceNumber es null salvo que el usuario haya elegido el número a mano.
    const { invoice, result: pdf } = await createInvoice(async (invoiceNumber) => {
      const invoice = {
        invoiceNumber,
        invoiceDate: formatDateUS(),
        workDate: isoToUS(data.workDate),
        services: data.services,
        total: sumPrices(data.services),
        createdAt: new Date().toISOString(),
      };
      const result = await generateInvoicePdf(invoice);
      return { invoice, result };
    }, data.invoiceNumber);
    sendPdf(res, invoice.invoiceNumber, pdf);
  } catch (err) {
    next(err);
  }
}

/** GET /api/invoices */
export async function list(_req, res, next) {
  try {
    const invoices = await listInvoices();
    res.json({ invoices: [...invoices].reverse() });
  } catch (err) {
    next(err);
  }
}

/** GET /api/invoices/:number/pdf — vuelve a generar el PDF de una factura guardada. */
export async function download(req, res, next) {
  const invoiceNumber = Number(req.params.number);
  if (!Number.isInteger(invoiceNumber)) {
    return res.status(400).json({ message: 'Número de factura inválido' });
  }
  try {
    const invoice = await findInvoice(invoiceNumber);
    if (!invoice) {
      return res.status(404).json({ message: `No existe la factura #${invoiceNumber}` });
    }
    sendPdf(res, invoiceNumber, await generateInvoicePdf(invoice));
  } catch (err) {
    next(err);
  }
}
