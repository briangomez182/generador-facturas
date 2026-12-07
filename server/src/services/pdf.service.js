/**
 * Generación del PDF en el servidor con Puppeteer (Chromium headless).
 * Se reutiliza una sola instancia del navegador entre peticiones.
 *
 * Si ya tenés Chrome/Chromium instalado y no querés que Puppeteer descargue el suyo,
 * definí PUPPETEER_EXECUTABLE_PATH con la ruta del ejecutable.
 */
import puppeteer from 'puppeteer';
import { renderInvoiceHtml } from '../templates/invoiceTemplate.js';

let browserPromise = null;

async function getBrowser() {
  if (!browserPromise) {
    browserPromise = puppeteer
      .launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--font-render-hinting=none'],
      })
      .then((browser) => {
        // Si el navegador se cierra o se cae, la próxima petición lanza uno nuevo.
        browser.on('disconnected', () => {
          browserPromise = null;
        });
        return browser;
      })
      .catch((err) => {
        browserPromise = null;
        throw err;
      });
  }
  return browserPromise;
}

/** Devuelve un Buffer con el PDF de la factura. */
export async function generateInvoicePdf(invoice) {
  const browser = await getBrowser();
  const page = await browser.newPage();
  try {
    await page.setContent(renderInvoiceHtml(invoice), { waitUntil: 'load' });
    await page.evaluateHandle('document.fonts.ready');
    const pdf = await page.pdf({
      format: 'letter',
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });
    return Buffer.from(pdf);
  } finally {
    await page.close().catch(() => {});
  }
}

export async function closeBrowser() {
  if (browserPromise) {
    const browser = await browserPromise.catch(() => null);
    browserPromise = null;
    await browser?.close().catch(() => {});
  }
}
