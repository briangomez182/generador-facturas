import { useCallback, useMemo, useState } from 'react';
import { normalizeCompanyCode, parsePrice, sumServices, todayIso } from '../utils/format.js';
import { hasErrors, validateForm, validateService, validateWorkDate } from '../utils/validation.js';

let nextId = 1;
const newService = () => ({ id: nextId++, companyCode: '', serviceName: '', price: '' });

const emptyErrors = () => ({ rows: {} });

/**
 * Estado del formulario: fecha del trabajo, lista dinámica de servicios, total y errores.
 * Los errores de un campo se muestran después de que el usuario lo toca o intenta enviar.
 */
export function useInvoiceForm() {
  const [workDate, setWorkDateState] = useState(todayIso());
  const [services, setServices] = useState(() => [newService()]);
  const [errors, setErrors] = useState(emptyErrors);
  const [submitted, setSubmitted] = useState(false);

  const total = useMemo(() => sumServices(services), [services]);

  const setWorkDate = useCallback(
    (value) => {
      setWorkDateState(value);
      if (submitted) setErrors((prev) => ({ ...prev, workDate: validateWorkDate(value) || undefined }));
    },
    [submitted],
  );

  const updateService = useCallback(
    (id, field, value) => {
      const current = services.find((s) => s.id === id);
      if (!current) return;
      const updated = { ...current, [field]: value };
      setServices((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
      // Tras el primer intento de envío, la validación es en vivo.
      if (submitted) {
        const rowErrors = validateService(updated);
        setErrors((e) => {
          const rows = { ...e.rows };
          if (Object.keys(rowErrors).length) rows[id] = rowErrors;
          else delete rows[id];
          return { ...e, rows };
        });
      }
    },
    [services, submitted],
  );

  /** Agrega el "#" al salir del campo si el usuario lo omitió. */
  const normalizeCode = useCallback((id) => {
    setServices((prev) =>
      prev.map((s) => (s.id === id ? { ...s, companyCode: normalizeCompanyCode(s.companyCode) } : s)),
    );
  }, []);

  const addService = useCallback(() => {
    setServices((prev) => [...prev, newService()]);
    setErrors((e) => ({ ...e, services: undefined }));
  }, []);

  const removeService = useCallback((id) => {
    setServices((prev) => prev.filter((s) => s.id !== id));
    setErrors((e) => {
      const rows = { ...e.rows };
      delete rows[id];
      return { ...e, rows };
    });
  }, []);

  /** Valida todo; devuelve el payload listo para el backend o null si hay errores. */
  const validate = useCallback(() => {
    setSubmitted(true);
    const result = validateForm({ workDate, services });
    setErrors(result);
    if (hasErrors(result)) return null;
    return {
      workDate,
      services: services.map((s) => ({
        companyCode: normalizeCompanyCode(s.companyCode),
        serviceName: s.serviceName.trim(),
        price: parsePrice(s.price),
      })),
    };
  }, [workDate, services]);

  const reset = useCallback(() => {
    setWorkDateState(todayIso());
    setServices([newService()]);
    setErrors(emptyErrors());
    setSubmitted(false);
  }, []);

  return {
    workDate,
    setWorkDate,
    services,
    updateService,
    normalizeCode,
    addService,
    removeService,
    total,
    errors,
    setErrors,
    validate,
    reset,
  };
}
