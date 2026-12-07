import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import invoicesRouter from './routes/invoices.routes.js';
import authRouter from './routes/auth.routes.js';
import { requireAuth } from './middlewares/requireAuth.js';
import { StoreCorruptedError } from './services/invoiceStore.service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIST = path.resolve(__dirname, '../../client/dist');

const app = express();
app.disable('x-powered-by');
// En Vercel la IP real del cliente llega en x-forwarded-for.
if (process.env.VERCEL) app.set('trust proxy', true);
app.use(express.json({ limit: '200kb' }));

app.use('/api/auth', authRouter);
// Toda la API de facturas exige sesión iniciada.
app.use('/api/invoices', requireAuth, invoicesRouter);

// En producción (npm run build + npm start) el backend también sirve el frontend compilado.
// En Vercel el frontend lo sirve la plataforma como estático.
if (!process.env.VERCEL && fs.existsSync(CLIENT_DIST)) {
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
  // Errores controlados con status propio (409 número ya usado / conflicto de concurrencia).
  if (err.publicMessage && Number.isInteger(err.status)) {
    return res.status(err.status).json({ message: err.publicMessage });
  }
  res.status(500).json({ message: 'No se pudo generar la factura. Intente nuevamente.' });
});


export default app;
