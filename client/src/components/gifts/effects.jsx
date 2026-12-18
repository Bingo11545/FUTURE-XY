import { useMemo } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { usePageVisibility } from './useSceneMotion.js';

/**
 * Decorative animated layers for the gift demos.
 *
 * Everything is DOM and CSS, so nothing extra downloads and the layers stay
 * cheap on a phone. Reduced-motion visitors get a still frame instead of the
 * animation, and the layers are hidden from assistive technology.
 */
function seeded(seed) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

const range = (count, seed, make) => {
  const random = seeded(seed);
  return Array.from({ length: count }, (_, index) => make(random, index));
};

/** `is-paused` stops every CSS animation in a layer while the tab is hidden. */
const pausedClass = (visible) => (visible ? '' : ' is-paused');

/** Animated glow ring used behind candles, stars and gift boxes. */
export function Glow({ active = true, tone = 'warm', className = '' }) {
  const reduced = useReducedMotion();
  const visible = usePageVisibility();
  if (!active) return null;
  return (
    <span
      className={`xf-glow xf-glow--${tone}${reduced ? ' is-static' : ''}${pausedClass(visible)}${className ? ` ${className}` : ''}`}
      aria-hidden="true"
    />
  );
}

export function Confetti({ count = 44, active = true, colors = ['#ff7ab8', '#ffd166', '#7bdff2', '#b388eb', '#f9f7f3'] }) {
  const reduced = useReducedMotion();
  const visible = usePageVisibility();
  const pieces = useMemo(
    () =>
      range(count, 7, (random) => ({
        left: `${Math.round(random() * 100)}%`,
        delay: `${(random() * 4).toFixed(2)}s`,
        duration: `${(3 + random() * 3.4).toFixed(2)}s`,
        drift: `${Math.round(random() * 120 - 60)}px`,
        rotate: `${Math.round(random() * 360)}deg`,
        color: colors[Math.floor(random() * colors.length)],
        width: 6 + Math.round(random() * 6),
        height: 8 + Math.round(random() * 8),
      })),
    [count, colors],
  );

  if (reduced || !active) return null;

  return (
    <div className={`gift-confetti${pausedClass(visible)}`} aria-hidden="true">
      {pieces.map((piece, index) => (
        <span
          key={index}
          style={{
            left: piece.left,
            width: piece.width,
            height: piece.height,
            background: piece.color,
            animationDelay: piece.delay,
            animationDuration: piece.duration,
            '--gift-drift': piece.drift,
            '--gift-rotate': piece.rotate,
          }}
        />
      ))}
    </div>
  );
}

export function Balloons({ count = 9, active = true }) {
  const reduced = useReducedMotion();
  const visible = usePageVisibility();
  const balloons = useMemo(
    () =>
      range(count, 21, (random) => ({
        left: `${4 + Math.round(random() * 90)}%`,
        delay: `${(random() * 6).toFixed(2)}s`,
        duration: `${(9 + random() * 7).toFixed(2)}s`,
        size: 42 + Math.round(random() * 30),
        hue: Math.round(random() * 40) + 320,
      })),
    [count],
  );

  if (!active) return null;

  return (
    <div className={`gift-balloons${reduced ? ' is-static' : ''}${pausedClass(visible)}`} aria-hidden="true">
      {balloons.map((balloon, index) => (
        <span
          key={index}
          className="gift-balloon"
          style={{
            left: balloon.left,
            width: balloon.size,
            height: balloon.size * 1.2,
            animationDelay: reduced ? undefined : balloon.delay,
            animationDuration: reduced ? undefined : balloon.duration,
            '--balloon-hue': balloon.hue,
          }}
        />
      ))}
    </div>
  );
}

export function Snowfall({ count = 54, active = true }) {
  const reduced = useReducedMotion();
  const visible = usePageVisibility();
  const flakes = useMemo(
    () =>
      range(count, 33, (random) => ({
        left: `${Math.round(random() * 100)}%`,
        delay: `${(random() * 12).toFixed(2)}s`,
        duration: `${(9 + random() * 10).toFixed(2)}s`,
        size: 2 + Math.round(random() * 5),
        opacity: 0.35 + random() * 0.55,
      })),
    [count],
  );

  if (!active) return null;

  return (
    <div className={`gift-snow${reduced ? ' is-static' : ''}${pausedClass(visible)}`} aria-hidden="true">
      {flakes.map((flake, index) => (
        <span
          key={index}
          style={{
            left: flake.left,
            width: flake.size,
            height: flake.size,
            opacity: flake.opacity,
            animationDelay: reduced ? undefined : flake.delay,
            animationDuration: reduced ? undefined : flake.duration,
          }}
        />
      ))}
    </div>
  );
}

export function FloatingHearts({ count = 16, active = true, petals = false }) {
  const reduced = useReducedMotion();
  const visible = usePageVisibility();
  const hearts = useMemo(
    () =>
      range(count, 47, (random) => ({
        left: `${Math.round(random() * 100)}%`,
        delay: `${(random() * 8).toFixed(2)}s`,
        duration: `${(10 + random() * 8).toFixed(2)}s`,
        size: 10 + Math.round(random() * 20),
        opacity: 0.25 + random() * 0.5,
      })),
    [count],
  );

  if (!active) return null;

  return (
    <div className={`gift-hearts${petals ? ' is-petals' : ''}${reduced ? ' is-static' : ''}${pausedClass(visible)}`} aria-hidden="true">
      {hearts.map((heart, index) => (
        <span
          key={index}
          style={{
            left: heart.left,
            width: heart.size,
            height: heart.size,
            opacity: heart.opacity,
            animationDelay: reduced ? undefined : heart.delay,
            animationDuration: reduced ? undefined : heart.duration,
          }}
        />
      ))}
    </div>
  );
}
