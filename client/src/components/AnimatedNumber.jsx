import { useEffect, useState } from 'react';
import { animate } from 'framer-motion';
import { formatMoney } from '../utils/format.js';

/** Muestra un importe que se anima suavemente cuando cambia. */
export default function AnimatedMoney({ value, className }) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const controls = animate(display, value, {
      duration: 0.45,
      ease: 'easeOut',
      onUpdate: (v) => setDisplay(Math.round(v * 100) / 100),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return <span className={className}>{formatMoney(display)}</span>;
}
