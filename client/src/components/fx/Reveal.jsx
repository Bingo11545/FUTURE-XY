import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';

/**
 * Scroll reveal that never hides content from assistive tech or from a browser
 * without IntersectionObserver: the hidden state is only applied when the
 * observer actually exists, and it is removed for good after the first entry.
 */
export function Reveal({
  as: Tag = 'div',
  className = '',
  delay = 0,
  once = true,
  children,
  style,
  ...rest
}) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const [supported] = useState(
    () => typeof window !== 'undefined' && typeof IntersectionObserver !== 'undefined',
  );
  const [shown, setShown] = useState(false);

  const armed = supported && !reduced && !(once && shown);

  useEffect(() => {
    if (reduced || shown) return undefined;
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.12 },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [reduced, shown]);

  return (
    <Tag
      ref={ref}
      className={`reveal${armed ? ' reveal--armed' : ''}${shown ? ' reveal--in' : ''}${className ? ` ${className}` : ''}`}
      style={{ '--reveal-delay': `${delay}ms`, ...style }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
