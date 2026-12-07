import app from './app.js';
import { initStore, storeDriverName, STORE_PATH } from './services/invoiceStore.service.js';
import { closeBrowser } from './services/pdf.service.js';

const PORT = Number(process.env.PORT) || 4000;

try {
  await initStore();
  console.log(`[store] usando ${storeDriverName() === 'redis' ? 'Redis (Upstash)' : STORE_PATH}`);
} catch (err) {
  // No se detiene el servidor ni se toca el archivo: las rutas devolverán el error controlado.
  console.error(`[store] ${err.message}`);
}

const server = app.listen(PORT, () => {
  console.log(`[server] Viking Repairs API escuchando en http://localhost:${PORT}`);
});

const shutdown = async () => {
  await closeBrowser();
  server.close(() => process.exit(0));
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
