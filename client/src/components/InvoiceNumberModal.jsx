import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import FieldError from './FieldError.jsx';
import { validateInvoiceNumber } from '../utils/validation.js';

/**
 * Pop-up para elegir a mano el INVOICE # de la próxima factura.
 * - `suggested`: número que asignaría el sistema.
 * - `current`: número manual vigente (null si se usa el automático).
 * - `usedNumbers`: números ya guardados en el historial, para avisar antes de enviar.
 * El backend vuelve a validar y responde 409 si el número ya existe.
 */
export default function InvoiceNumberModal({ open, suggested, current, usedNumbers, onSave, onReset, onClose }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  // Al abrir, precarga el número visible y enfoca el campo.
  useEffect(() => {
    if (!open) return;
    setValue(String(current ?? suggested ?? ''));
    setError(null);
    const id = setTimeout(() => inputRef.current?.select(), 50);
    return () => clearTimeout(id);
  }, [open, current, suggested]);

  // Escape cierra el pop-up.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  function handleSubmit(e) {
    e.preventDefault();
    const err = validateInvoiceNumber(value, usedNumbers);
    if (err) {
      setError(err);
      return;
    }
    const number = Number(value.trim());
    // Elegir el mismo número que el automático equivale a volver al automático.
    if (number === suggested) onReset();
    else onSave(number);
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-5 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.form
            role="dialog"
            aria-modal="true"
            aria-labelledby="invoice-number-title"
            onSubmit={handleSubmit}
            noValidate
            className="card w-full max-w-sm p-6"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          >
            <h2 id="invoice-number-title" className="text-lg font-semibold">Cambiar número de factura</h2>
            <p className="mt-1 text-sm text-gray-400">
              El sistema asignaría el <span className="font-semibold text-gray-500">#{suggested}</span>. Escribí otro
              número si lo necesitás.
            </p>

            <label htmlFor="invoiceNumber" className="field-label mt-5">Nuevo Invoice #</label>
            <input
              ref={inputRef}
              id="invoiceNumber"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              className={`input text-lg font-semibold tabular-nums ${error ? 'input-error' : ''}`}
              value={value}
              onChange={(e) => {
                setValue(e.target.value.replace(/[^\d]/g, ''));
                if (error) setError(null);
              }}
              aria-invalid={Boolean(error)}
              aria-describedby="invoiceNumber-err"
            />
            <FieldError id="invoiceNumber-err" message={error} />

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
              {current !== null && (
                <button
                  type="button"
                  onClick={onReset}
                  className="mr-auto text-sm font-semibold text-brand-600 hover:text-brand-700"
                >
                  Usar automático (#{suggested})
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="rounded-2xl px-4 py-2.5 text-sm font-semibold text-gray-500 transition hover:bg-gray-100"
              >
                Cancelar
              </button>
              <button type="submit" className="btn-primary px-5 py-2.5 text-sm">
                Guardar
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
