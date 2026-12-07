import { getSession } from '../services/auth.service.js';

/** Exige una sesión válida (cookie vr_session firmada y vigente). */
export function requireAuth(req, res, next) {
  const session = getSession(req);
  if (!session) {
    return res.status(401).json({ message: 'Sesión expirada o no iniciada' });
  }
  req.user = session;
  next();
}
