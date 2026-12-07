import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Dashboard from './Dashboard.jsx';
import LoginPage from './components/LoginPage.jsx';
import Spinner from './components/Spinner.jsx';
import { useToast } from './components/Toast.jsx';
import { fetchMe, logout } from './api/auth.js';
import { UNAUTHORIZED_EVENT } from './api/invoices.js';

/**
 * Puerta de acceso: confirma la sesión con /api/auth/me y recién entonces monta el Dashboard.
 * status: 'checking' | 'anon' | 'authed'
 */
export default function App() {
  const toast = useToast();
  const [status, setStatus] = useState('checking');
  const [username, setUsername] = useState('');
  const statusRef = useRef(status);
  statusRef.current = status;

  useEffect(() => {
    let active = true;
    fetchMe()
      .then((me) => {
        if (!active) return;
        setUsername(me.username);
        setStatus('authed');
      })
      .catch(() => active && setStatus('anon'));
    return () => {
      active = false;
    };
  }, []);

  // Cualquier 401 de la API devuelve al login.
  useEffect(() => {
    const onUnauthorized = () => {
      if (statusRef.current === 'authed') toast.info('Sesión expirada', 'Inicie sesión nuevamente.');
      statusRef.current = 'anon';
      setStatus('anon');
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [toast]);

  const handleLogin = useCallback((user) => {
    setUsername(user);
    setStatus('authed');
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await logout();
      setStatus('anon');
    } catch (err) {
      toast.error('No se pudo cerrar la sesión', err.message);
    }
  }, [toast]);

  return (
    <AnimatePresence mode="wait">
      {status === 'checking' && (
        <motion.div
          key="checking"
          className="grid min-h-screen place-items-center text-brand-600"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="status"
          aria-label="Verificando sesión"
        >
          <Spinner className="h-8 w-8" />
        </motion.div>
      )}
      {status === 'anon' && (
        <motion.div key="login" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <LoginPage onLogin={handleLogin} />
        </motion.div>
      )}
      {status === 'authed' && (
        <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <Dashboard username={username} onLogout={handleLogout} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
