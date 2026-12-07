import { useCallback, useEffect, useState } from 'react';
import { fetchNextInvoice } from '../api/invoices.js';

/** Consulta al backend el próximo INVOICE # y la fecha de hoy (MM/DD/YYYY). */
export function useNextInvoice() {
  const [data, setData] = useState({ invoiceNumber: null, invoiceDate: '' });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setData(await fetchNextInvoice());
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { ...data, error, loading, refresh };
}
