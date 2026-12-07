/**
 * Generación del PDF en el servidor con Puppeteer (Chromium headless).
 * Se reutiliza una sola instancia del navegador entre peticiones.
 *
 * Si ya tenés Chrome/Chromium instalado y no querés que Puppeteer descargue el suyo,
 * definí PUPPETEER_EXECUTABLE_PATH con la ruta del ejecutable.
 *
 * En Vercel (process.env.VERCEL) se usa puppeteer-core + @sparticuz/chromium.
 */
import { renderInvoiceHtml } from '../templates/invoiceTemplate.js';

let browserPromise = null;

/** Lanza el navegador según el entorno (imports dinámicos para no cargar lo que no se usa). */
async function launchBrowser() {
  if (process.env.VERCEL) {
    const [{ default: puppeteer }, { default: chromium }] = await Promise.all([
      import('puppeteer-core'),
      import('@sparticuz/chromium'),
    ]);
    return puppeteer.launch({
      args: chromium.args,
      executablePath: await chromium.executablePath(),
      headless: chromium.headless,
    });
  }
  const args = ['--no-sandbox', '--disable-setuid-sandbox', '--font-render-hinting=none'];
  try {
    const { default: puppeteer } = await import('puppeteer');
    return await puppeteer.launch({ headless: true, args });
  } catch (err) {
    // Sin puppeteer instalado: puppeteer-core con un Chrome local.
    if (err.code !== 'ERR_MODULE_NOT_FOUND' || !process.env.PUPPETEER_EXECUTABLE_PATH) throw err;
    const { default: puppeteer } = await import('puppeteer-core');
    return puppeteer.launch({
      headless: true,
      args,
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH,
    });
  }
}

async function getBrowser() {
  if (!browserPromise) {
    browserPromise = launchBrowser()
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
