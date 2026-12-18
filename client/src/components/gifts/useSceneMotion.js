import { useEffect, useState } from 'react';

/**
 * Tracks whether the tab is visible. Decorative layers pause while the page is
 * hidden, so a background tab cannot keep animating on a phone.
 */
export function usePageVisibility() {
  const [visible, setVisible] = useState(() =>
    typeof document === 'undefined' ? true : document.visibilityState !== 'hidden',
  );

  useEffect(() => {
    const onChange = () => setVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  return visible;
}

/**
 * Writes the scroll position to a CSS variable (`--scene-scroll`) with one
 * requestAnimationFrame per frame. The scene uses it for slow parallax layers.
 * Skipped entirely when the visitor prefers reduced motion.
 */
export function useScrollParallax(ref) {
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof window === 'undefined') return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    let frame = 0;
    const update = () => {
      frame = 0;
      element.style.setProperty('--scene-scroll', `${Math.round(window.scrollY)}px`);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [ref]);
}
