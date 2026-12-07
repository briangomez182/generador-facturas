import { AnimatePresence, motion } from 'framer-motion';
import { formatMoney, isoToUS, normalizeCompanyCode, parsePrice } from '../utils/format.js';

/**
 * Vista previa en vivo con la misma estructura que el PDF del servidor
 * (INVOICE-150-JS.pdf): logo, INVOICE, metadatos, DESCRIPTION/AMOUNT, Fecha, Total y THANK YOU.
 */
export default function InvoicePreview({ invoiceNumber, invoiceDate, workDate, services, total }) {
  const visible = services.filter((s) => s.companyCode.trim() || s.serviceName.trim() || s.price !== '');

  return (
    <div className="relative mx-auto aspect-[8.5/11] w-full max-w-[26rem] overflow-hidden rounded-md bg-white font-mono text-[9px] text-black shadow-[0_20px_50px_-20px_rgba(0,0,0,0.35)] ring-1 ring-black/5">
      <div className="absolute inset-0 px-[11.8%] pt-[11.4%]">
        {/* Encabezado */}
        <div className="relative h-[13.2%]">
          <img src="/logo.png" alt="" className="absolute right-[4.5%] top-0 h-[68%] rounded-full" />
          <p className="absolute bottom-0 left-0 text-[2.6em] font-bold leading-none tracking-wide text-brand-600 sm:text-[3em]">
            INVOICE
          </p>
        </div>
        <p className="mt-[3%] border-b-2 border-black pb-[1%] text-[1.15em] font-bold sm:text-[1.3em]">Viking Repairs LLC</p>

        {/* Metadatos */}
        <div className="mt-[2%] space-y-[1.4%] text-[0.8em] font-bold">
          <div className="flex justify-end gap-[8%]">
            <span>INVOICE #</span>
            <span className="w-[18%] text-right text-gray-500">{invoiceNumber ?? '—'}</span>
          </div>
          <div className="flex justify-end gap-[8%]">
            <span>INVOICE DATE</span>
            <span className="w-[18%] text-right text-gray-500">{invoiceDate || '—'}</span>
          </div>
        </div>

        {/* Tabla */}
        <div className="mt-[4%] flex justify-between border-y-[3px] border-black py-[1.6%] text-[1.05em] font-bold text-brand-600 sm:text-[1.15em]">
          <span>DESCRIPTION</span>
          <span>AMOUNT</span>
        </div>
        <ul className="mt-[1.5%] space-y-[1%]">
          <AnimatePresence initial={false}>
            {visible.length === 0 && (
              <motion.li key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-gray-300">
                Agregue un servicio…
              </motion.li>
            )}
            {visible.map((s) => {
              const price = parsePrice(s.price);
              return (
                <motion.li
                  key={s.id}
                  layout
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="flex justify-between gap-3"
                >
                  <span className="min-w-0 break-words">
                    <strong>{normalizeCompanyCode(s.companyCode) || '#____'} –</strong>{' '}
                    {s.serviceName.trim() || <span className="text-gray-300">Servicio</span>}
                  </span>
                  <strong className="shrink-0">{Number.isFinite(price) && price > 0 ? formatMoney(price) : '$—'}</strong>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
        <p className="mt-[2%]">Fecha {isoToUS(workDate) || '__/__/____'}</p>

        {/* Cierre */}
        <div className="ml-[18%] mt-[11%]">
          <div className="flex text-[1.35em] text-brand-600 sm:text-[1.5em]">
            <span className="w-[42%] pl-[2%]">Total</span>
            <motion.span key={total} initial={{ scale: 1.15 }} animate={{ scale: 1 }} className="origin-left">
              {formatMoney(total)} USD
            </motion.span>
          </div>
          <p className="mt-[2%] inline-block font-script text-[2em] italic text-brand-600 underline decoration-[1.5px] underline-offset-2 sm:text-[2.2em]">
            THANK YOU
          </p>
        </div>
      </div>
    </div>
  );
}
