import { useEffect, useRef } from 'react';
import { useFinePointer, useReducedMotion } from '../../hooks/useReducedMotion.js';

/**
 * Adds a small pointer-driven tilt and a light spot to a card.
 *
 * Writes only CSS custom properties (--tilt-x, --tilt-y, --spot-x, --spot-y) on
 * pointermove, batched in a single requestAnimationFrame per card, and clears
 * them on leave. Disabled for touch devices and reduced motion.
 */
export function TiltCard({
  as: Tag = 'div',
  className = '',
  tilt = 4,
  children,
  ...rest
}) {
  const ref = useRef(null);
  const frame = useRef(0);
  const reduced = useReducedMotion();
  const finePointer = useFinePointer();
  const active = finePointer && !reduced;

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const reset = () => {
    cancelAnimationFrame(frame.current);
    const element = ref.current;
    if (!element) return;
    element.classList.remove('is-tilting');
    element.style.removeProperty('--tilt-x');
    element.style.removeProperty('--tilt-y');
    element.style.removeProperty('--spot-x');
    element.style.removeProperty('--spot-y');
  };

  const onPointerMove = (event) => {
    if (!active || event.pointerType === 'touch') return;
    const element = ref.current;
    if (!element) return;

    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;

    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      element.style.setProperty('--spot-x', `${(x * 100).toFixed(2)}%`);
      element.style.setProperty('--spot-y', `${(y * 100).toFixed(2)}%`);
      element.style.setProperty('--tilt-y', `${((x - 0.5) * tilt * 2).toFixed(2)}deg`);
      element.style.setProperty('--tilt-x', `${((0.5 - y) * tilt * 2).toFixed(2)}deg`);
      element.classList.add('is-tilting');
    });
  };

  return (
    <Tag
      ref={ref}
      className={`tilt-surface${className ? ` ${className}` : ''}`}
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
      onBlur={reset}
      {...rest}
    >
      {children}
    </Tag>
  );
}
