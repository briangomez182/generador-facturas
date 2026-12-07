/**
 * Plantilla HTML/CSS de la factura. Replica la distribución de INVOICE-150-JS.pdf
 * (hoja Letter, márgenes de 1 pulgada) con los acentos en el rojo corporativo #c13234.
 *
 * El logo y las fuentes se incrustan en Base64, así el PDF nunca depende de rutas
 * externas ni de fuentes instaladas en el sistema.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeHtml, formatMoney } from '../utils/format.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.resolve(__dirname, '../../assets');

const toDataUri = (file, mime) =>
  `data:${mime};base64,${fs.readFileSync(path.join(ASSETS, file)).toString('base64')}`;

// Se cargan una sola vez al importar el módulo.
const LOGO = toDataUri('logo.png', 'image/png');
const MONO_REGULAR = toDataUri('fonts/inconsolata-400.woff2', 'font/woff2');
const MONO_BOLD = toDataUri('fonts/inconsolata-700.woff2', 'font/woff2');
const SCRIPT = toDataUri('fonts/quintessential-400.woff2', 'font/woff2');

export const BRAND_RED = '#c13234';

/**
 * @param {{ invoiceNumber:number, invoiceDate:string, workDate:string,
 *           services:{companyCode:string, serviceName:string, price:number}[], total:number }} invoice
 *   invoiceDate y workDate ya vienen en formato MM/DD/YYYY.
 */
export function renderInvoiceHtml(invoice) {
  const rows = invoice.services
    .map(
      (s) => `
        <tr>
          <td class="desc"><strong>${escapeHtml(s.companyCode)} &ndash;</strong> ${escapeHtml(s.serviceName)}</td>
          <td class="amount">${escapeHtml(formatMoney(s.price))}</td>
        </tr>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>INVOICE ${invoice.invoiceNumber}</title>
<style>
  @font-face { font-family: 'InvoiceMono'; font-weight: 400; src: url(${MONO_REGULAR}) format('woff2'); }
  @font-face { font-family: 'InvoiceMono'; font-weight: 700; src: url(${MONO_BOLD}) format('woff2'); }
  @font-face { font-family: 'InvoiceScript'; font-weight: 400; src: url(${SCRIPT}) format('woff2'); }

  @page { size: letter; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 8.5in; }
  body {
    font-family: 'InvoiceMono', Consolas, 'Courier New', monospace;
    color: #000;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .page { padding: 90pt 72pt 72pt 72pt; }

  /* ---- Encabezado ---- */
  .header { position: relative; height: 104pt; }
  .logo {
    position: absolute; right: 22pt; top: 0;
    width: 70pt; height: 70pt; border-radius: 50%;
  }
  .title {
    position: absolute; left: 0; bottom: 0;
    font-size: 47pt; font-weight: 700; line-height: 1; letter-spacing: 0.5pt;
    color: ${BRAND_RED};
  }
  .company {
    margin-top: 22pt;
    font-size: 18pt; font-weight: 700; line-height: 1.2;
    padding-bottom: 6pt;
    border-bottom: 2pt solid #000;
  }

  /* ---- Metadatos ---- */
  .meta { width: 100%; margin-top: 8pt; border-collapse: collapse; }
  .meta td { font-size: 10.5pt; font-weight: 700; padding: 4pt 0 9pt; }
  .meta .label { text-align: right; padding-right: 30pt; }
  .meta .value { width: 82pt; text-align: right; color: #7f7f7f; padding-right: 8pt; }

  /* ---- Tabla de servicios ---- */
  .services { width: 100%; margin-top: 18pt; border-collapse: collapse; }
  .services thead th {
    color: ${BRAND_RED}; font-size: 15pt; font-weight: 700;
    padding: 9pt 0 10pt;
    border-top: 2.5pt solid #000; border-bottom: 2.5pt solid #000;
  }
  .services thead th.desc { text-align: left; }
  .services thead th.amount { text-align: right; }
  .services tbody td { font-size: 12pt; padding: 8pt 0 0; vertical-align: top; }
  .services tbody tr:first-child td { padding-top: 10pt; }
  .services td.desc { padding-right: 16pt; }
  .services td.amount { text-align: right; font-weight: 700; white-space: nowrap; padding-right: 3pt; }
  .services tbody tr { page-break-inside: avoid; }

  .work-date { margin-top: 12pt; font-size: 12pt; }

  /* ---- Cierre ---- */
  .closing { margin-top: 62pt; margin-left: 84pt; page-break-inside: avoid; }
  .total { display: flex; font-size: 18pt; color: ${BRAND_RED}; }
  .total .label { width: 175pt; padding-left: 7pt; }
  .thanks {
    display: inline-block; margin-top: 10pt;
    font-family: 'InvoiceScript', serif; font-size: 27pt; font-style: italic; color: ${BRAND_RED};
    text-decoration: underline; text-decoration-thickness: 1.5pt; text-underline-offset: 3pt;
  }
</style>
</head>
<body>
  <div class="page">
    <div class="header">
      <img class="logo" src="${LOGO}" alt="Viking Repairs LLC" />
      <div class="title">INVOICE</div>
    </div>
    <div class="company">Viking Repairs LLC</div>

    <table class="meta">
      <tr><td class="label">INVOICE #</td><td class="value">${invoice.invoiceNumber}</td></tr>
      <tr><td class="label">INVOICE DATE</td><td class="value">${escapeHtml(invoice.invoiceDate)}</td></tr>
    </table>

    <table class="services">
      <thead>
        <tr><th class="desc">DESCRIPTION</th><th class="amount">AMOUNT</th></tr>
      </thead>
      <tbody>${rows}
      </tbody>
    </table>

    <div class="work-date">Fecha ${escapeHtml(invoice.workDate)}</div>

    <div class="closing">
      <div class="total">
        <span class="label">Total</span>
        <span class="value">${escapeHtml(formatMoney(invoice.total))} USD</span>
      </div>
      <div class="thanks">THANK YOU</div>
    </div>
  </div>
</body>
</html>`;
}
