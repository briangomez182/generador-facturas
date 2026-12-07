import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import Header from './components/Header.jsx';
import InvoiceMetaChips, { InvoiceNumberChip } from './components/InvoiceMetaChips.jsx';
import ServiceRow from './components/ServiceRow.jsx';
import InvoicePreview from './components/InvoicePreview.jsx';
import HistoryCard from './components/HistoryCard.jsx';
import FieldError from './components/FieldError.jsx';
import AnimatedMoney from './components/AnimatedNumber.jsx';
import Spinner from './components/Spinner.jsx';
import InvoiceNumberModal from './components/InvoiceNumberModal.jsx';
import PdfReadyModal from './components/PdfReadyModal.jsx';
import { useToast } from './components/Toast.jsx';
import { useInvoiceForm } from './hooks/useInvoiceForm.js';
import { useNextInvoice } from './hooks/useNextInvoice.js';
import { canSharePdf, fetchInvoices, generateInvoice, saveBlob, sharePdf } from './api/invoices.js';
import { formatMoney } from './utils/format.js';
import { mapServerErrors } from './utils/validation.js';
import { fadeUp } from './utils/motion.js';

/** Pantalla principal (solo se monta con la sesión confirmada). */
export default function Dashboard({ username, onLogout }) {
  const toast = useToast();
  const form = useInvoiceForm();
  const next = useNextInvoice();
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  // Número elegido a mano para la próxima factura (null = lo asigna el sistema).
  const [customNumber, setCustomNumber] = useState(null);
  const [numberModalOpen, setNumberModalOpen] = useState(false);
  const invoiceNumber = customNumber ?? next.invoiceNumber;
  const usedNumbers = useMemo(() => history.map((inv) => inv.invoiceNumber), [history]);
  const openNumberModal = useCallback(() => setNumberModalOpen(true), []);
  const closeNumberModal = useCallback(() => setNumberModalOpen(false), []);
  // PDF recién obtenido esperando que el usuario lo guarde (solo en teléfonos).
  const [readyPdf, setReadyPdf] = useState(null);
  const closeReadyPdf = useCallback(() => setReadyPdf(null), []);

  /**
   * En teléfonos abre directo el menú de compartir; en computadoras lo descarga.
   * Si el navegador rechaza compartir (p.ej. venció el toque del usuario en iOS mientras se
   * generaba el PDF), muestra el aviso para compartirlo con un toque. Nunca lanza errores.
   * Devuelve true si abrió el aviso (que ya informa que la factura está lista).
   */
  const deliverPdf = useCallback(async (pdf) => {
    if (canSharePdf()) {
      try {
        await sharePdf(pdf.blob, pdf.filename);
        return false;
      } catch {
        setReadyPdf(pdf);
        return true;
      }
    }
    saveBlob(pdf.blob, pdf.filename);
    return false;
  }, []);
  const shake = useAnimationControls();
  const shakeForm = () => shake.start({ x: [0, -6, 6, -4, 4, 0], transition: { duration: 0.4 } });

  const loadHistory = useCallback(async () => {
    try {
      setHistory(await fetchInvoices());
    } catch {
      /* el error del backend ya se muestra vía useNextInvoice */
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    // Un 401 ya devuelve la app al login; no hace falta otro aviso.
    if (next.error && next.error.status !== 401) toast.error('No se pudo conectar con el servidor', next.error.message);
  }, [next.error, toast]);

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = form.validate();
    if (!payload) {
      shakeForm();
      toast.error('Revise los campos marcados', 'Hay datos vacíos o inválidos en la factura.');
      return;
    }

    setGenerating(true);
    try {
      const { blob, filename, invoiceNumber: generated } = await generateInvoice(
        customNumber === null ? payload : { ...payload, invoiceNumber: customNumber },
      );
      // Se entrega primero (sin esperas) para que el menú de compartir conserve el toque del usuario.
      const delivery = deliverPdf({ blob, filename, invoiceNumber: generated });
      const total = form.total;
      form.reset();
      setCustomNumber(null);
      if (!(await delivery)) toast.success(`Factura #${generated} generada`, `${filename} · ${formatMoney(total)} USD`);
      await Promise.all([next.refresh(), loadHistory()]);
    } catch (err) {
      if (err.status === 409 && customNumber !== null) {
        // El número manual ya existe (p.ej. lo usaron desde otra pestaña): reabrir el pop-up.
        await loadHistory();
        setNumberModalOpen(true);
      } else if (err.status === 400 && err.errors) {
        form.setErrors(mapServerErrors(err.errors, form.services));
        shakeForm();
      }
      toast.error('No se generó la factura', err.message);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="min-h-screen overflow-x-hidden pb-16">
      <Header
        username={username}
        onLogout={onLogout}
        mobileTitle={
          <InvoiceNumberChip
            hero
            invoiceNumber={invoiceNumber}
            loading={next.loading && !next.invoiceNumber}
            isCustomNumber={customNumber !== null}
            onEditNumber={openNumberModal}
          />
        }
      >
        <InvoiceMetaChips
          invoiceNumber={invoiceNumber}
          isCustomNumber={customNumber !== null}
          onEditNumber={openNumberModal}
          invoiceDate={next.invoiceDate}
          workDate={form.workDate}
          loading={next.loading && !next.invoiceNumber}
        />
      </Header>

      <InvoiceNumberModal
        open={numberModalOpen}
        suggested={next.invoiceNumber}
        current={customNumber}
        usedNumbers={usedNumbers}
        onSave={(number) => {
          setCustomNumber(number);
          setNumberModalOpen(false);
        }}
        onReset={() => {
          setCustomNumber(null);
          setNumberModalOpen(false);
        }}
        onClose={closeNumberModal}
      />

      <PdfReadyModal pdf={readyPdf} onClose={closeReadyPdf} />

      <main className="relative mx-auto -mt-20 grid max-w-6xl grid-cols-1 gap-6 px-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        {/* -------- Formulario -------- */}
        <motion.form {...fadeUp(0.1)} onSubmit={handleSubmit} noValidate className="min-w-0 space-y-6">
          <section className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-gray-100 pb-5">
              <div>
                <h2 className="text-lg font-semibold">Datos de la factura</h2>
                <p className="text-sm text-gray-400">La fecha de emisión la asigna el sistema. Para cambiar el número, tocá el Invoice #.</p>
              </div>
              <div className="w-full min-w-0 sm:w-52">
                <label htmlFor="workDate" className="field-label">Fecha del trabajo</label>
                <input
                  id="workDate"
                  type="date"
                  className={`input ${form.errors.workDate ? 'input-error' : ''}`}
                  value={form.workDate}
                  onChange={(e) => form.setWorkDate(e.target.value)}
                  aria-invalid={Boolean(form.errors.workDate)}
                  aria-describedby="workDate-err"
                />
                <FieldError id="workDate-err" message={form.errors.workDate} />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between">
              <h3 className="font-semibold">Servicios</h3>
              <span className="text-xs text-gray-400">{form.services.length} en la factura</span>
            </div>

            <motion.ul animate={shake} className="mt-3 space-y-3">
              <AnimatePresence initial={false} mode="popLayout">
                {form.services.map((s, i) => (
                  <ServiceRow
                    key={s.id}
                    index={i}
                    service={s}
                    errors={form.errors.rows[s.id]}
                    onChange={(field, value) => form.updateService(s.id, field, value)}
                    onBlurCode={() => form.normalizeCode(s.id)}
                    onRemove={() => form.removeService(s.id)}
                    canRemove={form.services.length > 1}
                  />
                ))}
              </AnimatePresence>
            </motion.ul>
            <FieldError message={form.errors.services} />

            <motion.button
              type="button"
              layout
              onClick={form.addService}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brand-200 py-3 text-sm font-semibold text-brand-600 transition hover:border-brand-400 hover:bg-brand-50"
            >
              <span className="text-lg leading-none">+</span> Agregar servicio
            </motion.button>
          </section>

          {/* Total + acción principal */}
          <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <p className="field-label mb-0">Total</p>
              <p className="text-3xl font-semibold text-brand-600">
                <AnimatedMoney value={form.total} className="tabular-nums" /> <span className="text-lg text-gray-400">USD</span>
              </p>
            </div>
            <motion.button
              type="submit"
              disabled={generating || Boolean(next.error)}
              whileHover={generating ? undefined : { y: -2 }}
              whileTap={generating ? undefined : { scale: 0.97 }}
              className="btn-primary min-w-[14rem]"
            >
              <AnimatePresence mode="wait" initial={false}>
                {generating ? (
                  <motion.span key="loading" className="flex items-center gap-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <Spinner /> Generando PDF…
                  </motion.span>
                ) : (
                  <motion.span key="idle" className="flex items-center gap-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14" />
                    </svg>
                    Generar factura
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </section>
        </motion.form>

        {/* -------- Vista previa + historial -------- */}
        <motion.aside {...fadeUp(0.2)} className="min-w-0 space-y-6 lg:sticky lg:top-6 lg:self-start">
          <section className="card p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Vista previa</h2>
              <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" /> En vivo
              </span>
            </div>
            <div className="rounded-2xl bg-gray-100/70 p-4">
              <InvoicePreview
                invoiceNumber={invoiceNumber}
                invoiceDate={next.invoiceDate}
                workDate={form.workDate}
                services={form.services}
                total={form.total}
              />
            </div>
          </section>
          <HistoryCard invoices={history} loading={historyLoading} onPdf={deliverPdf} />
        </motion.aside>
      </main>
    </div>
  );
}
