import { forwardRef } from 'react';
import { motion } from 'framer-motion';
import FieldError from './FieldError.jsx';
import { sanitizeCompanyCodeInput } from '../utils/format.js';

/** Texto con el que arranca el nombre del servicio al entrar al campo vacío. */
const NAME_PREFIX = 'TGH ';

/** Una fila de servicio: código empresarial, nombre y precio. */
const ServiceRow = forwardRef(function ServiceRow(
  { index, service, errors = {}, onChange, onBlurCode, onRemove, canRemove },
  ref,
) {
  const id = (field) => `svc-${service.id}-${field}`;
  const hasError = Object.keys(errors).length > 0;

  return (
    <motion.li
      ref={ref}
      layout
      initial={{ opacity: 0, y: -12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: -40, scale: 0.95, transition: { duration: 0.2 } }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      className={`relative rounded-2xl border p-4 transition-colors ${
        hasError ? 'border-brand-200 bg-brand-50/40' : 'border-gray-100 bg-white'
      }`}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-50 text-xs text-brand-600">
            {index + 1}
          </span>
          Servicio
        </span>
        <motion.button
          type="button"
          onClick={onRemove}
          disabled={!canRemove}
          whileTap={{ scale: 0.9 }}
          className="rounded-lg px-2 py-1 text-xs font-medium text-gray-400 transition hover:bg-brand-50 hover:text-brand-600 disabled:pointer-events-none disabled:opacity-0"
          aria-label={`Eliminar servicio ${index + 1}`}
        >
          Eliminar
        </motion.button>
      </div>

      <div className="grid gap-3 sm:grid-cols-[8rem_1fr_9rem]">
        <div>
          <label htmlFor={id('code')} className="field-label">Código</label>
          <input
            id={id('code')}
            className={`input font-mono ${errors.companyCode ? 'input-error' : ''}`}
            placeholder="#0724"
            value={service.companyCode}
            maxLength={5}
            inputMode="numeric"
            pattern="[0-9]*"
            onChange={(e) => onChange('companyCode', sanitizeCompanyCodeInput(e.target.value))}
            onBlur={onBlurCode}
            aria-invalid={Boolean(errors.companyCode)}
            aria-describedby={id('code-err')}
            autoComplete="off"
          />
          <FieldError id={id('code-err')} message={errors.companyCode} />
        </div>
        <div>
          <label htmlFor={id('name')} className="field-label">Nombre del servicio</label>
          <input
            id={id('name')}
            className={`input ${errors.serviceName ? 'input-error' : ''}`}
            placeholder="TGH A758 Demo tile"
            value={service.serviceName}
            onChange={(e) => onChange('serviceName', e.target.value)}
            onFocus={(e) => {
              if (service.serviceName.trim()) return;
              onChange('serviceName', NAME_PREFIX);
              // Cursor al final, después de "TGH ".
              const input = e.target;
              requestAnimationFrame(() => input.setSelectionRange(NAME_PREFIX.length, NAME_PREFIX.length));
            }}
            onBlur={() => {
              // Si solo quedó el prefijo, se vacía para que la validación pida el nombre.
              if (service.serviceName.trim() === NAME_PREFIX.trim()) onChange('serviceName', '');
            }}
            aria-invalid={Boolean(errors.serviceName)}
            aria-describedby={id('name-err')}
          />
          <FieldError id={id('name-err')} message={errors.serviceName} />
        </div>
        <div>
          <label htmlFor={id('price')} className="field-label">Precio (USD)</label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">$</span>
            <input
              id={id('price')}
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              className={`input pl-7 tabular-nums ${errors.price ? 'input-error' : ''}`}
              placeholder="860"
              value={service.price}
              onChange={(e) => onChange('price', e.target.value)}
              aria-invalid={Boolean(errors.price)}
              aria-describedby={id('price-err')}
            />
          </div>
          <FieldError id={id('price-err')} message={errors.price} />
        </div>
      </div>
    </motion.li>
  );
});

export default ServiceRow;
