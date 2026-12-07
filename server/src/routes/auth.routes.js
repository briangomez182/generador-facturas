import { Router } from 'express';
import {
  createSessionToken,
  getSession,
  SESSION_TTL_MS,
  sessionCookie,
  verifyCredentials,
} from '../services/auth.service.js';
import { loginRateLimit, registerFailure, resetFailures } from '../middlewares/loginRateLimit.js';

const router = Router();

/** POST /api/auth/login { username, password } */
router.post('/login', loginRateLimit, async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    if (!verifyCredentials(username, password)) {
      await registerFailure(req.ip);
      return res.status(401).json({ message: 'Usuario o contraseña incorrectos' });
    }
    await resetFailures(req.ip);
    res.set('Set-Cookie', sessionCookie(createSessionToken(username), SESSION_TTL_MS / 1000));
    res.set('Cache-Control', 'no-store');
    res.json({ username });
  } catch (err) {
    next(err);
  }
});

/** POST /api/auth/logout: borra la cookie de sesión. */
router.post('/logout', (_req, res) => {
  res.set('Set-Cookie', sessionCookie('', 0));
  res.status(204).end();
});

/** GET /api/auth/me: devuelve el usuario de la sesión actual. */
router.get('/me', (req, res) => {
  const session = getSession(req);
  res.set('Cache-Control', 'no-store');
  if (!session) return res.status(401).json({ message: 'Sesión expirada o no iniciada' });
  res.json({ username: session.username });
});

export default router;
