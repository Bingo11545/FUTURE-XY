import { useEffect, useState } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';

const LINES = [
  '> initializing environment...',
  '> loading digital services...',
  '> building modern experiences...',
  '> connecting infrastructure...',
  '> optimizing performance...',
  '> system ready_',
];

const FULL_TEXT = LINES.join('\n');

/**
 * Hero terminal: types the boot sequence character by character, then restarts.
 * The panel itself is decorative, so it is hidden from assistive technology and
 * the whole sequence renders at once for reduced-motion users.
 */
export function HeroTerminal() {
  const reduced = useReducedMotion();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (reduced) return undefined;

    if (count < FULL_TEXT.length) {
      const timer = window.setTimeout(
        () => setCount((value) => value + 1),
        34 + Math.random() * 46,
      );
      return () => window.clearTimeout(timer);
    }

    const restart = window.setTimeout(() => setCount(0), 3000);
    return () => window.clearTimeout(restart);
  }, [count, reduced]);

  const typed = reduced ? FULL_TEXT : FULL_TEXT.slice(0, count);
  const lines = typed.split('\n');

  return (
    <div className="hero-terminal" aria-hidden="true">
      <div className="hero-terminal__bar">
        <span className="hero-terminal__dots">
          <i />
          <i />
          <i />
        </span>
        <span className="hero-terminal__label">future-xy · terminal</span>
      </div>

      <pre className="hero-terminal__body">
        {lines.map((line, index) => (
          <span className="hero-terminal__line" key={index}>
            {line}
            {index === lines.length - 1 ? <span className="hero-terminal__caret" /> : null}
          </span>
        ))}
      </pre>
    </div>
  );
}
