import { motion } from 'framer-motion';

/** Cabecera roja con el logo, inspirada en las pantallas de app.jpg. */
/**
 * `mobileTitle` (opcional) reemplaza al título "Nueva factura" en pantallas de menos de 700px.
 */
export default function Header({ children, username, onLogout, mobileTitle }) {
  return (
    <header className="relative overflow-hidden bg-brand-600 pb-28 text-white">
      {/* Formas decorativas suaves */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-brand-800/40 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-500/40 via-transparent to-brand-900/40" />

      {onLogout && (
        <motion.div
          className="relative mx-auto flex max-w-6xl items-center justify-end gap-3 px-5 pt-5 sm:px-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          {username && (
            <span className="flex items-center gap-2 text-sm text-white/80">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4 4-6 8-6s8 2 8 6" />
              </svg>
              {username}
            </span>
          )}
          <motion.button
            type="button"
            onClick={onLogout}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.96 }}
            className="rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-white ring-1 ring-white/25 transition hover:bg-white/25"
          >
            Cerrar sesión
          </motion.button>
        </motion.div>
      )}

      <div className={`relative mx-auto flex max-w-6xl items-center justify-between gap-6 px-5 sm:px-8 ${onLogout ? 'pt-3' : 'pt-8'}`}>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-white/70">Viking Repairs LLC</p>
          {mobileTitle && <div className="mt-3 min-[700px]:hidden">{mobileTitle}</div>}
          <h1
            className={`mt-2 text-3xl font-semibold leading-tight sm:text-4xl ${
              mobileTitle ? 'hidden min-[700px]:block' : ''
            }`}
          >
            Nueva
            <br />
            factura
          </h1>
        </motion.div>
        <motion.img
          src="/logo.png"
          alt="Logo de Viking Repairs LLC"
          className="h-20 w-20 rounded-full shadow-2xl ring-4 ring-white/20 sm:h-24 sm:w-24"
          initial={{ opacity: 0, scale: 0.6, rotate: -20 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 160, damping: 14, delay: 0.1 }}
          whileHover={{ rotate: 8, scale: 1.05 }}
        />
      </div>
      <div className="relative mx-auto mt-6 max-w-6xl px-5 sm:px-8">{children}</div>
    </header>
  );
}
