import { useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import Spinner from './Spinner.jsx';
import FieldError from './FieldError.jsx';
import { login } from '../api/auth.js';
import { fadeUp } from '../utils/motion.js';

/** Pantalla de inicio de sesión, con el mismo estilo que el dashboard. */
export default function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const passwordRef = useRef(null);
  const shake = useAnimationControls();
  const shakeCard = () => shake.start({ x: [0, -6, 6, -4, 4, 0], transition: { duration: 0.4 } });

  async function handleSubmit(e) {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Ingrese usuario y contraseña.');
      shakeCard();
      return;
    }

    setLoading(true);
    setError('');
    try {
      const me = await login(username.trim(), password);
      onLogin(me.username);
    } catch (err) {
      setError(err.status ? err.message : 'No se pudo conectar con el servidor.');
      setPassword('');
      shakeCard();
      passwordRef.current?.focus();
    } finally {
      setLoading(false);
    }
  }

  const invalid = Boolean(error);

  return (
    <div className="min-h-screen overflow-x-hidden pb-16">
      {/* Banda roja superior, igual que la cabecera del dashboard */}
      <div className="relative h-72 overflow-hidden bg-brand-600">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-brand-800/40 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-500/40 via-transparent to-brand-900/40" />
      </div>

      <main className="relative mx-auto -mt-56 w-full max-w-md px-5 sm:px-8">
        <motion.div {...fadeUp(0.05)} className="mb-6 flex flex-col items-center text-center text-white">
          <motion.img
            src="/logo.png"
            alt="Logo de Viking Repairs LLC"
            className="h-20 w-20 rounded-full shadow-2xl ring-4 ring-white/20 sm:h-24 sm:w-24"
            initial={{ opacity: 0, scale: 0.6, rotate: -20 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 160, damping: 14, delay: 0.1 }}
            whileHover={{ rotate: 8, scale: 1.05 }}
          />
          <p className="mt-4 text-sm font-medium uppercase tracking-[0.2em] text-white/70">Viking Repairs LLC</p>
        </motion.div>

        <motion.div {...fadeUp(0.15)}>
          <motion.form animate={shake} onSubmit={handleSubmit} noValidate className="card space-y-5 p-6 sm:p-8">
            <div>
              <h1 className="text-2xl font-semibold">Iniciar sesión</h1>
              <p className="text-sm text-gray-400">Ingrese sus credenciales para acceder al generador de facturas.</p>
            </div>

            <div>
              <label htmlFor="username" className="field-label">Usuario</label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
                className={`input ${invalid ? 'input-error' : ''}`}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                aria-invalid={invalid}
                aria-describedby="login-err"
              />
            </div>

            <div>
              <label htmlFor="password" className="field-label">Contraseña</label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  ref={passwordRef}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className={`input pr-12 ${invalid ? 'input-error' : ''}`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={invalid}
                  aria-describedby="login-err"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-gray-400 transition hover:text-brand-600"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={showPassword}
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                    {showPassword && <path d="M4 4l16 16" />}
                  </svg>
                </button>
              </div>
              <FieldError id="login-err" message={error} />
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={loading ? undefined : { y: -2 }}
              whileTap={loading ? undefined : { scale: 0.97 }}
              className="btn-primary w-full"
            >
              <AnimatePresence mode="wait" initial={false}>
                {loading ? (
                  <motion.span key="loading" className="flex items-center gap-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <Spinner /> Ingresando…
                  </motion.span>
                ) : (
                  <motion.span key="idle" className="flex items-center gap-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    Ingresar
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </motion.form>
        </motion.div>
      </main>
    </div>
  );
}
