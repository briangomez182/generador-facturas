import { AnimatePresence, motion } from 'framer-motion';
import { isoToUS } from '../utils/format.js';

function Chip({ label, value, active = false, delay = 0, loading = false, onClick, badge, title, className = '', valueClassName = '' }) {
  const Tag = onClick ? motion.button : motion.div;
  return (
    <Tag
      {...(onClick
        ? { type: 'button', onClick, title, 'aria-label': title, whileHover: { y: -2 }, whileTap: { scale: 0.97 } }
        : {})}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.45 }}
      className={`group rounded-2xl px-4 py-3 text-left ${className} ${
        active ? 'bg-white text-brand-600 shadow-lg' : 'bg-white/15 text-white backdrop-blur'
      } ${onClick ? 'cursor-pointer outline-none ring-brand-200 focus-visible:ring-4' : ''}`}
    >
      <p
        className={`flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider ${
          active ? 'text-brand-400' : 'text-white/70'
        }`}
      >
        {label}
        {badge && (
          <span className="rounded-full bg-brand-50 px-1.5 py-px text-[9px] font-semibold normal-case tracking-normal text-brand-600">
            {badge}
          </span>
        )}
        {onClick && (
          <svg
            viewBox="0 0 24 24"
            className="ml-auto h-3.5 w-3.5 opacity-60 transition group-hover:opacity-100"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4zM13.5 6.5l4 4" />
          </svg>
        )}
      </p>
      <AnimatePresence mode="wait">
        <motion.p
          key={value || 'empty'}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className={`mt-0.5 whitespace-nowrap font-semibold tabular-nums ${valueClassName || 'text-xl sm:text-2xl'}`}
        >
          {loading ? <span className="inline-block h-6 w-16 animate-pulse rounded bg-current opacity-20" /> : value || '—'}
        </motion.p>
      </AnimatePresence>
    </Tag>
  );
}

/**
 * Chip del INVOICE #: clickeable (abre el pop-up para cambiar el número) si llega `onEditNumber`.
 * `hero` lo agranda para usarlo como título de la cabecera en pantallas angostas.
 */
export function InvoiceNumberChip({ invoiceNumber, loading, isCustomNumber, onEditNumber, hero = false, className = '' }) {
  return (
    <Chip
      label="Invoice #"
      value={invoiceNumber ? String(invoiceNumber) : ''}
      active
      loading={loading}
      delay={0.15}
      onClick={invoiceNumber ? onEditNumber : undefined}
      title="Cambiar número de factura"
      badge={isCustomNumber ? 'manual' : null}
      className={`min-w-[7.5rem] shrink-0 ${className}`}
      valueClassName={hero ? 'text-3xl' : ''}
    />
  );
}

/**
 * Chips con INVOICE #, INVOICE DATE y la fecha del trabajo.
 * Debajo de 700px el INVOICE # se muestra en la cabecera (en lugar del título) y las dos
 * fechas comparten una sola fila a partes iguales.
 */
export default function InvoiceMetaChips({ invoiceNumber, invoiceDate, workDate, loading, isCustomNumber, onEditNumber }) {
  const dateChip = 'min-w-0 flex-1 min-[700px]:min-w-[7.5rem] min-[700px]:flex-none';
  const dateValue = 'text-base min-[360px]:text-lg min-[700px]:text-xl sm:text-2xl';
  return (
    <div className="flex gap-3 pb-1 min-[700px]:overflow-x-auto">
      <InvoiceNumberChip
        invoiceNumber={invoiceNumber}
        loading={loading}
        isCustomNumber={isCustomNumber}
        onEditNumber={onEditNumber}
        className="hidden min-[700px]:block"
      />
      <Chip label="Invoice date" value={invoiceDate} loading={loading} delay={0.22} className={dateChip} valueClassName={dateValue} />
      <Chip label="Fecha trabajo" value={isoToUS(workDate)} delay={0.29} className={dateChip} valueClassName={dateValue} />
    </div>
  );
}
