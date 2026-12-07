import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import invoicesRouter from './routes/invoices.routes.js';
import authRouter from './routes/auth.routes.js';
import { requireAuth } from './middlewares/requireAuth.js';
import { initStore, STORE_PATH, StoreCorruptedError } from './services/invoiceStore.service.js';
import { closeBrowser } from './services/pdf.service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4000;
const CLIENT_DIST = path.resolve(__dirname, '../../client/dist');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '200kb' }));

app.use('/api/auth', authRouter);
// Toda la API de facturas exige sesión iniciada.
app.use('/api/invoices', requireAuth, invoicesRouter);

// En producción (npm run build + npm start) el backend también sirve el frontend compilado.
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
  app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(CLIENT_DIST, 'index.html')));
}

app.use('/api', (_req, res) => res.status(404).json({ message: 'Ruta no encontrada' }));

// Manejador de errores centralizado.
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'El cuerpo de la petición no es un JSON válido' });
  }
  console.error('[error]', err);
  if (err instanceof StoreCorruptedError) {
    return res.status(500).json({ message: err.publicMessage });
  }
  res.status(500).json({ message: 'No se pudo generar la factura. Intente nuevamente.' });
});

try {
  await initStore();
  console.log(`[store] usando ${STORE_PATH}`);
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
