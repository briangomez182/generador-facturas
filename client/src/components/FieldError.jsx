import { AnimatePresence, motion } from 'framer-motion';

/** Mensaje de error animado debajo de un campo. */
export default function FieldError({ message, id }) {
  return (
    <AnimatePresence initial={false}>
      {message && (
        <motion.p
          id={id}
          key={message}
          initial={{ opacity: 0, height: 0, y: -4 }}
          animate={{ opacity: 1, height: 'auto', y: 0 }}
          exit={{ opacity: 0, height: 0, y: -4 }}
          transition={{ duration: 0.2 }}
          className="mt-1.5 overflow-hidden text-xs font-medium text-brand-600"
          role="alert"
        >
          {message}
        </motion.p>
      )}
    </AnimatePresence>
  );
}
