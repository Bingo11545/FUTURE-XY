import { useEffect, useRef } from 'react';
import { useFinePointer, useReducedMotion } from '../../hooks/useReducedMotion.js';

/**
 * One pointer listener for the whole site:
 * - a small cyan dot that tracks the cursor closely
 * - a slower, softer aura that lags behind
 * - ambient CSS variables consumed by the page background
 *
 * Only transform/opacity and CSS variables are written, the animation loop
 * stops once everything has settled, and the whole effect is skipped on touch
 * devices and when the user prefers reduced motion.
 */
export function CursorGlow() {
  const reduced = useReducedMotion();
  const finePointer = useFinePointer();
  const enabled = finePointer && !reduced;

  const dot = useRef(null);
  const aura = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;

    const root = document.documentElement;
    let hero = document.querySelector('.hero');
    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight * 0.35;
    let dotX = targetX;
    let dotY = targetY;
    let auraX = targetX;
    let auraY = targetY;
    let frame = 0;
    let running = false;

    const loop = () => {
      dotX += (targetX - dotX) * 0.36;
      dotY += (targetY - dotY) * 0.36;
      auraX += (targetX - auraX) * 0.11;
      auraY += (targetY - auraY) * 0.11;

      if (dot.current) {
        dot.current.style.transform = `translate3d(${dotX.toFixed(2)}px, ${dotY.toFixed(2)}px, 0)`;
      }
      if (aura.current) {
        aura.current.style.transform = `translate3d(${auraX.toFixed(2)}px, ${auraY.toFixed(2)}px, 0)`;
      }

      const settled =
        Math.abs(targetX - dotX) < 0.4 &&
        Math.abs(targetY - dotY) < 0.4 &&
        Math.abs(targetX - auraX) < 0.4 &&
        Math.abs(targetY - auraY) < 0.4;

      if (settled) {
        running = false;
        return;
      }
      frame = requestAnimationFrame(loop);
    };

    const onPointerMove = (event) => {
      targetX = event.clientX;
      targetY = event.clientY;

      root.style.setProperty('--xy-pointer-x', `${targetX.toFixed(1)}px`);
      root.style.setProperty('--xy-pointer-y', `${targetY.toFixed(1)}px`);

      // Hero-local light: same listener, expressed in hero coordinates so the
      // glow stays under the pointer while the page scrolls.
      if (!hero || !hero.isConnected) hero = document.querySelector('.hero');
      if (hero) {
        const rect = hero.getBoundingClientRect();
        const inside =
          event.clientX >= rect.left &&
          event.clientX <= rect.right &&
          event.clientY >= rect.top &&
          event.clientY <= rect.bottom;

        hero.style.setProperty('--hero-light-x', `${(event.clientX - rect.left).toFixed(0)}px`);
        hero.style.setProperty('--hero-light-y', `${(event.clientY - rect.top).toFixed(0)}px`);
        if (inside !== hero.classList.contains('is-light-on')) {
          hero.classList.toggle('is-light-on', inside);
        }
      }

      if (!running) {
        running = true;
        frame = requestAnimationFrame(loop);
      }

      const node = event.target instanceof Element ? event.target : null;
      const interactive = Boolean(
        node?.closest(
          'a, button, [role="button"], summary, input, textarea, select, label, .service-card, .product-card, .project-card, .ui-btn',
        ),
      );
      if (interactive !== root.classList.contains('is-pointer-interactive')) {
        root.classList.toggle('is-pointer-interactive', interactive);
      }
    };

    const onPointerLeave = () => root.classList.remove('is-pointer-interactive');

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      cancelAnimationFrame(frame);
      root.classList.remove('is-pointer-interactive');
      root.style.removeProperty('--xy-pointer-x');
      root.style.removeProperty('--xy-pointer-y');
      if (hero?.isConnected) {
        hero.classList.remove('is-light-on');
        hero.style.removeProperty('--hero-light-x');
        hero.style.removeProperty('--hero-light-y');
      }
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <span className="cursor-aura" ref={aura} aria-hidden="true" />
      <span className="cursor-dot" ref={dot} aria-hidden="true" />
    </>
  );
}
