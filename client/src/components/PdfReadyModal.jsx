import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { downloadFromServer, sharePdf } from '../api/invoices.js';
import { useToast } from './Toast.jsx';

/**
 * Aviso "PDF listo" para teléfonos, usado solo cuando no se pudo abrir el menú de compartir
 * automáticamente (el navegador exige un toque reciente y generar el PDF tarda unos segundos).
 * - Compartir (principal): menú del sistema (Guardar en Archivos, WhatsApp, mail, Drive…).
 * - Descargar: descarga nativa desde el servidor, conserva el nombre INVOICE-<n>.pdf.
 *
 * @param {{ pdf: { blob: Blob, filename: string, invoiceNumber: number } | null, onClose: () => void }} props
 */
export default function PdfReadyModal({ pdf, onClose }) {
  const toast = useToast();
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    if (!pdf) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pdf, onClose]);

  async function handleShare() {
    setSharing(true);
    try {
      if (await sharePdf(pdf.blob, pdf.filename)) onClose();
    } catch (err) {
      toast.error('No se pudo abrir el menú para guardar', err.message);
    } finally {
      setSharing(false);
    }
  }

  function handleDownload() {
    downloadFromServer(pdf.invoiceNumber);
    onClose();
  }

  return (
    <AnimatePresence>
      {pdf && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 backdrop-blur-sm sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pdf-ready-title"
            className="card w-full max-w-sm p-6 text-center"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          >
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
                <path d="M14 3v5h5M9 14l2 2 4-4" />
              </svg>
            </div>
            <h2 id="pdf-ready-title" className="mt-4 text-lg font-semibold">
              Factura #{pdf.invoiceNumber} lista
            </h2>
            <p className="mt-1 break-all text-sm text-gray-400">{pdf.filename}</p>

            <button type="button" onClick={handleShare} disabled={sharing} className="btn-primary mt-6 w-full">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 15V4m0 0L8 8m4-4l4 4M6 12H5a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-6a1 1 0 0 0-1-1h-1" />
              </svg>
              Compartir
            </button>
            <div className="mt-3 flex justify-center gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="rounded-2xl px-4 py-2.5 text-sm font-semibold text-brand-600 transition hover:bg-brand-50"
              >
                Descargar
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-2xl px-4 py-2.5 text-sm font-semibold text-gray-500 transition hover:bg-gray-100"
              >
                Cerrar
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
