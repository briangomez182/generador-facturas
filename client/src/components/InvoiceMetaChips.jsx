import { AnimatePresence, motion } from 'framer-motion';
import { isoToUS } from '../utils/format.js';

function Chip({ label, value, active = false, delay = 0, loading = false }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.45 }}
      className={`min-w-[7.5rem] shrink-0 rounded-2xl px-4 py-3 ${
        active ? 'bg-white text-brand-600 shadow-lg' : 'bg-white/15 text-white backdrop-blur'
      }`}
    >
      <p className={`text-[11px] font-medium uppercase tracking-wider ${active ? 'text-brand-400' : 'text-white/70'}`}>
        {label}
      </p>
      <AnimatePresence mode="wait">
        <motion.p
          key={value || 'empty'}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="mt-0.5 text-xl font-semibold tabular-nums sm:text-2xl"
        >
          {loading ? <span className="inline-block h-6 w-16 animate-pulse rounded bg-current opacity-20" /> : value || '—'}
        </motion.p>
      </AnimatePresence>
    </motion.div>
  );
}

/** Chips de solo lectura con INVOICE #, INVOICE DATE y la fecha del trabajo. */
export default function InvoiceMetaChips({ invoiceNumber, invoiceDate, workDate, loading }) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-1">
      <Chip label="Invoice #" value={invoiceNumber ? String(invoiceNumber) : ''} active loading={loading} delay={0.15} />
      <Chip label="Invoice date" value={invoiceDate} loading={loading} delay={0.22} />
      <Chip label="Fecha trabajo" value={isoToUS(workDate)} delay={0.29} />
    </div>
  );
}
