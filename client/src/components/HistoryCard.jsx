import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { downloadInvoice } from '../api/invoices.js';
import { formatMoney } from '../utils/format.js';
import { useToast } from './Toast.jsx';
import Spinner from './Spinner.jsx';

/**
 * Historial de facturas guardadas, con re-descarga.
 * `onPdf({ blob, filename, invoiceNumber })` (puede ser async) decide cómo entregar el PDF (descarga o compartir).
 */
export default function HistoryCard({ invoices, loading, onPdf }) {
  const toast = useToast();
  const [busy, setBusy] = useState(null);

  async function handleDownload(number) {
    setBusy(number);
    let pdf;
    try {
      const { blob, filename } = await downloadInvoice(number);
      pdf = { blob, filename, invoiceNumber: number };
    } catch (err) {
      toast.error('No se pudo descargar', err.message);
      setBusy(null);
      return;
    }
    try {
      // onPdf maneja sus propios errores (p.ej. si no se pudo abrir el menú de compartir).
      await onPdf(pdf);
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Historial</h2>
        <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-600">
          {invoices.length} {invoices.length === 1 ? 'factura' : 'facturas'}
        </span>
      </div>

      {loading && invoices.length === 0 ? (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-2xl bg-gray-100" />
          ))}
        </div>
      ) : invoices.length === 0 ? (
        <p className="rounded-2xl bg-gray-50 p-4 text-center text-sm text-gray-400">
          Todavía no se generaron facturas.
        </p>
      ) : (
        <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
          <AnimatePresence initial={false}>
            {invoices.map((inv) => (
              <motion.li
                key={inv.invoiceNumber}
                layout
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-3 rounded-2xl border border-gray-100 p-3 transition hover:border-brand-100 hover:bg-brand-50/30"
              >
                <span className="grid h-10 w-12 shrink-0 place-items-center rounded-xl bg-brand-600 text-sm font-semibold text-white">
                  {inv.invoiceNumber}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {inv.services.map((s) => s.serviceName).join(', ')}
                  </p>
                  <p className="text-xs text-gray-400">
                    {inv.invoiceDate} · Trabajo {inv.workDate}
                  </p>
                </div>
                <span className="text-sm font-semibold tabular-nums text-brand-600">{formatMoney(inv.total)}</span>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => handleDownload(inv.invoiceNumber)}
                  disabled={busy !== null}
                  className="grid h-9 w-9 place-items-center rounded-xl text-gray-400 transition hover:bg-white hover:text-brand-600 disabled:opacity-50"
                  aria-label={`Descargar factura ${inv.invoiceNumber}`}
                  title="Descargar PDF"
                >
                  {busy === inv.invoiceNumber ? (
                    <Spinner className="h-4 w-4" />
                  ) : (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14" />
                    </svg>
                  )}
                </motion.button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </section>
  );
}
