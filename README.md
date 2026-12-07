# Generador de Facturas · Viking Repairs LLC

Aplicación web para crear facturas (INVOICE) en PDF. El formulario está hecho en React + Vite + Tailwind, y el PDF se genera **en el servidor** (Express + Puppeteer) con la misma estructura que `INVOICE-150-JS.pdf`. El correlativo y el historial se guardan en `server/data/invoices.json`.

## Requisitos

- Node.js 20 o superior (probado con Node 22).
- Conexión a internet la primera vez: `npm install` descarga Chromium para Puppeteer (~150 MB).

## Puesta en marcha

```bash
cd generador-facturas
npm install          # instala server/ y client/ (npm workspaces)
npm run dev          # backend en http://localhost:4000 + frontend en http://localhost:5173
```

Abrí **http://localhost:5173**.

## Acceso / Login

La app exige iniciar sesión: sin sesión no se ve el dashboard y la API de facturas responde `401`.

- **Usuario:** `jeka`.
- **Contraseña:** se entrega por separado. En el repo solo existe su **hash scrypt**, guardado en `server/.env` (`AUTH_PASSWORD_HASH`). Nunca se guarda en texto plano.
- `server/.env` está en `.gitignore`; usá `server/.env.example` como plantilla. El servidor lo carga con `node --env-file-if-exists=.env` (Node ≥ 22.9). **Si cambiás `.env`, reiniciá `npm run dev`** (el modo watch no lo detecta).
- **Rotar la contraseña:**
  ```bash
  cd server
  printf '%s' 'nueva-contraseña' | node scripts/hash-password.js   # imprime AUTH_PASSWORD_HASH=scrypt$...
  ```
  Reemplazá la línea `AUTH_PASSWORD_HASH=` en `server/.env` y reiniciá el servidor.
- **`SESSION_SECRET`:** secreto (mín. 32 caracteres) con el que se firma la cookie de sesión. Generalo con `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`. Cambiarlo cierra todas las sesiones abiertas.
- Si falta `AUTH_PASSWORD_HASH` o `SESSION_SECRET` (o es corto), el servidor lo informa al arrancar y el login queda deshabilitado (no hay valores por defecto).
- La sesión es una cookie `vr_session` firmada (HMAC-SHA256), `HttpOnly`, `SameSite=Strict`, válida 12 h (`Secure` con `NODE_ENV=production`).
- Tras 5 intentos fallidos desde una misma IP en 15 minutos, el login responde `429` hasta que pase la ventana (el contador vive en memoria y se reinicia con el servidor).

### Modo producción (un solo proceso)

```bash
npm run build        # compila el frontend en client/dist
npm start            # Express sirve la app y la API en http://localhost:4000
```

### Variables de entorno opcionales

| Variable | Uso | Por defecto |
|---|---|---|
| `AUTH_USERNAME` | Usuario habilitado (en `server/.env`) | `jeka` |
| `AUTH_PASSWORD_HASH` | Hash scrypt de la contraseña (en `server/.env`) | — (obligatoria) |
| `SESSION_SECRET` | Secreto de firma de la cookie (en `server/.env`) | — (obligatoria) |
| `PORT` | Puerto del backend | `4000` |
| `INVOICES_FILE` | Ruta de `invoices.json` | `server/data/invoices.json` |
| `PUPPETEER_EXECUTABLE_PATH` | Usar un Chrome/Chromium ya instalado | el que descarga Puppeteer |

## Estructura

```
generador-facturas/
├── package.json                 # workspaces + scripts dev/build/start
├── server/
│   ├── assets/
│   │   ├── logo.png             # logo recortado desde la captura de pantalla
│   │   └── fonts/               # Inconsolata (≈ Consolas) y Quintessential, licencia OFL
│   ├── data/                    # aquí se crea invoices.json
│   ├── .env / .env.example      # credenciales (hash) y SESSION_SECRET
│   ├── scripts/hash-password.js # genera AUTH_PASSWORD_HASH
│   └── src/
│       ├── index.js             # app Express, manejo de errores, sirve client/dist
│       ├── routes/invoices.routes.js, auth.routes.js
│       ├── middlewares/requireAuth.js, loginRateLimit.js
│       ├── controllers/invoices.controller.js
│       ├── services/
│       │   ├── auth.service.js           # scrypt + cookie de sesión firmada
│       │   ├── invoiceStore.service.js   # invoices.json + mutex + escritura atómica
│       │   └── pdf.service.js            # Puppeteer -> Buffer PDF
│       ├── templates/invoiceTemplate.js  # HTML/CSS de la factura (logo y fuentes en Base64)
│       ├── validators/invoice.validator.js
│       └── utils/format.js
└── client/
    ├── index.html, vite.config.js, tailwind.config.js, postcss.config.js
    ├── public/logo.png
    └── src/
        ├── App.jsx                # verifica la sesión: login o dashboard
        ├── Dashboard.jsx, main.jsx, index.css
        ├── api/invoices.js, auth.js
        ├── hooks/useInvoiceForm.js, useNextInvoice.js
        ├── utils/format.js, validation.js, motion.js
        └── components/
            Header, LoginPage, InvoiceMetaChips, ServiceRow, InvoicePreview,
            HistoryCard, Toast, Spinner, FieldError, AnimatedNumber
```

## API

Todas las rutas `/api/invoices/*` requieren la cookie de sesión; sin ella responden `401 { message: 'Sesión expirada o no iniciada' }`.

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/login` | `{ username, password }` → `200 { username }` + cookie de sesión, `401` credenciales inválidas, `429` demasiados intentos |
| POST | `/api/auth/logout` | Borra la cookie de sesión (`204`) |
| GET | `/api/auth/me` | `200 { username }` si hay sesión válida, si no `401` |
| GET | `/api/invoices/next-number` | `{ invoiceNumber, invoiceDate }` (próximo número y fecha de hoy `MM/DD/YYYY`) |
| POST | `/api/invoices/generate` | Valida, genera el PDF, guarda y responde `application/pdf` (`INVOICE-{n}.pdf`) |
| GET | `/api/invoices` | Historial (más reciente primero) |
| GET | `/api/invoices/:number/pdf` | Vuelve a generar el PDF de una factura guardada |

Cuerpo de `POST /api/invoices/generate`:

```json
{
  "workDate": "2026-12-04",
  "services": [
    { "companyCode": "#0724", "serviceName": "TGH A758 Demo tile", "price": 860 }
  ]
}
```

Errores de validación: `400` con `{ message, errors }`, donde `errors` usa las claves `workDate`, `services` y `services.{índice}`.

## Reglas del correlativo

- Si `invoices.json` no existe, se crea con `{ "lastInvoiceNumber": 149, "invoices": [] }`, así la primera factura es la **150**.
- El número solo avanza cuando la validación pasa **y** el PDF se generó bien.
- Las peticiones simultáneas se encolan (mutex), así no se repiten números.
- Si el archivo está dañado, la API responde un error claro y **no** lo sobrescribe. Corregilo a mano (o restaurá una copia) y reiniciá.
- Para empezar en otro número, editá `lastInvoiceNumber` con el servidor detenido.

## Deploy en Vercel

1. Importá el repo en Vercel (usa `vercel.json`: build `npm run build`, estático `client/dist`, API en `api/index.js`).
2. En Vercel > Storage creá una base Upstash Redis y conectala al proyecto (inyecta `KV_REST_API_URL`/`KV_REST_API_TOKEN`; también se aceptan `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN`).
3. Variables de entorno: `AUTH_USERNAME`, `AUTH_PASSWORD_HASH`, `SESSION_SECRET`, las de Redis y `PUPPETEER_SKIP_DOWNLOAD=true`.
4. Migrá el historial existente (con las variables de Redis en `server/.env`): `cd server && node --env-file-if-exists=.env scripts/migrate-to-redis.js` (`--force` para sobrescribir).
