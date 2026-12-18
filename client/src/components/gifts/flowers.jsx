import { useMemo } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { usePageVisibility } from './useSceneMotion.js';

/**
 * Original SVG flower system for the digital gift demos.
 *
 * Shapes are drawn once per flower with solid layered fills (no image files and
 * no external icons). Blooming is a CSS scale animation with a staggered delay;
 * falling petals are light CSS shapes. Every layer can be switched off by the
 * page's stage state, and all animation pauses while the tab is hidden.
 */
const TONES = {
  rose: ['#fbe0e7', '#f5bccb', '#e889a4', '#c85c7c', '#a84361'],
  blush: ['#fdeef0', '#f8d6db', '#efb4c0', '#dd8b9d', '#bf6d81'],
  gold: ['#fff6d9', '#fbe7b4', '#f0cb76', '#d9a848', '#b9862f'],
  snow: ['#ffffff', '#f1f8f6', '#dcebe7', '#bfd7d1', '#9dbbb4'],
  poinsettia: ['#f0697c', '#e03a55', '#c2203b', '#9c172e', '#741022'],
  daisy: ['#fffdf7', '#fdf5e4', '#f8e7c4', '#eed49d', '#d9b877'],
  violet: ['#f2e9ff', '#e2d1fa', '#cbb0ef', '#ae8bd9', '#8f69bf'],
};

const PETAL = 'M0 0 C -10 -10 -8 -28 0 -36 C 8 -28 10 -10 0 0 Z';
const WIDE_PETAL = 'M0 0 C -14 -9 -12 -27 0 -33 C 12 -27 14 -9 0 0 Z';
const LEAF = 'M0 0 C -15 -9 -13 -27 0 -35 C 13 -27 15 -9 0 0 Z';

function Rose({ palette }) {
  const rings = [
    { count: 8, scale: 1, color: palette[1], opacity: 0.9, offset: 0 },
    { count: 7, scale: 0.86, color: palette[2], opacity: 0.95, offset: 24 },
    { count: 5, scale: 0.66, color: palette[3], opacity: 0.95, offset: 12 },
    { count: 3, scale: 0.44, color: palette[4], opacity: 1, offset: 40 },
  ];

  return (
    <>
      {rings.map((ring, ringIndex) =>
        Array.from({ length: ring.count }, (_, index) => {
          const angle = (360 / ring.count) * index + ring.offset;
          return (
            <path
              key={`${ringIndex}-${index}`}
              d={PETAL}
              fill={ring.color}
              opacity={ring.opacity}
              transform={`rotate(${angle}) scale(${ring.scale})`}
            />
          );
        }),
      )}
      <circle r="3.2" fill={palette[4]} opacity="0.85" />
    </>
  );
}

function Blossom({ palette }) {
  return (
    <>
      {Array.from({ length: 6 }, (_, index) => (
        <path
          key={index}
          d={WIDE_PETAL}
          fill={palette[index % 2 === 0 ? 0 : 1]}
          opacity="0.95"
          transform={`rotate(${index * 60}) scale(0.94)`}
        />
      ))}
      <circle r="6.4" fill={palette[2]} />
      <circle r="3.4" fill={palette[4]} opacity="0.85" />
    </>
  );
}

function Daisy({ palette }) {
  return (
    <>
      {Array.from({ length: 10 }, (_, index) => (
        <path
          key={index}
          d={PETAL}
          fill={palette[index % 2 === 0 ? 0 : 1]}
          opacity="0.92"
          transform={`rotate(${index * 36}) scale(0.52, 0.92)`}
        />
      ))}
      <circle r="7" fill={palette[2]} />
      <circle r="3.6" fill={palette[4]} opacity="0.8" />
    </>
  );
}

function Poinsettia({ palette }) {
  return (
    <>
      {Array.from({ length: 6 }, (_, index) => (
        <path
          key={index}
          d={LEAF}
          fill={palette[index % 3 === 0 ? 2 : 1]}
          opacity="0.95"
          transform={`rotate(${index * 60}) scale(1)`}
        />
      ))}
      {Array.from({ length: 5 }, (_, index) => {
        const angle = (360 / 5) * index + 18;
        return (
          <circle
            key={`c-${index}`}
            cx={0}
            cy={-7}
            r="2.4"
            fill={TONES.gold[2]}
            transform={`rotate(${angle})`}
          />
        );
      })}
    </>
  );
}

export function Flower({
  kind = 'rose',
  tone = 'rose',
  size = 72,
  delay = 0,
  rotate = 0,
  bloom = true,
  className = '',
  style,
}) {
  const palette = TONES[tone] ?? TONES.rose;

  return (
    <span
      className={`xf-flower${bloom ? ' xf-flower--bloom' : ''}${className ? ` ${className}` : ''}`}
      style={{
        width: size,
        height: size,
        '--xf-delay': `${delay}s`,
        '--xf-rotate': `${rotate}deg`,
        ...style,
      }}
      aria-hidden="true"
    >
      <svg className="xf-flower__svg" viewBox="-42 -42 84 84" focusable="false">
        {kind === 'blossom' ? (
          <Blossom palette={palette} />
        ) : kind === 'daisy' ? (
          <Daisy palette={palette} />
        ) : kind === 'poinsettia' ? (
          <Poinsettia palette={palette} />
        ) : (
          <Rose palette={palette} />
        )}
      </svg>
    </span>
  );
}

/** Absolutely positioned cluster. `flowers` items take left/top/size/kind/tone/delay. */
export function FlowerCluster({ flowers = [], active = true, className = '' }) {
  const visible = usePageVisibility();
  if (!active) return null;

  return (
    <div className={`xf-cluster${className ? ` ${className}` : ''}${visible ? '' : ' is-paused'}`} aria-hidden="true">
      {flowers.map((flower, index) => (
        <Flower
          key={`${flower.kind ?? 'rose'}-${index}`}
          {...flower}
          className={`xf-cluster__item${flower.className ? ` ${flower.className}` : ''}`}
        />
      ))}
    </div>
  );
}

/**
 * Falling petals with three depth layers: small and blurred far petals, medium
 * petals and a few larger near petals. Counts stay low for mobile.
 */
export function PetalRain({ active = true, tone = 'rose', count = 18, variant = '', className = '' }) {
  const reduced = useReducedMotion();
  const visible = usePageVisibility();
  const petals = useMemo(() => {
    let seed = 19 + count;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    return Array.from({ length: count }, (_, index) => {
      const depth = index % 3 === 0 ? 3 : index % 3 === 1 ? 2 : 1;
      return {
        index,
        depth,
        left: `${Math.round(random() * 100)}%`,
        size: depth === 3 ? 12 + random() * 8 : depth === 2 ? 8 + random() * 6 : 5 + random() * 5,
        duration: (depth === 3 ? 11 : depth === 2 ? 15 : 20) + random() * 9,
        delay: -random() * 24,
        sway: `${Math.round((random() - 0.5) * 160)}px`,
        spin: `${Math.round(280 + random() * 420)}deg`,
        opacity: depth === 3 ? 0.85 : depth === 2 ? 0.65 : 0.45,
      };
    });
  }, [count]);

  if (!active || reduced) return null;

  return (
    <div
      className={`xf-petals xf-petals--${tone}${variant ? ` xf-petals--${variant}` : ''}${className ? ` ${className}` : ''}${visible ? '' : ' is-paused'}`}
      aria-hidden="true"
    >
      {petals.map((petal) => (
        <span
          key={petal.index}
          className={`xf-petal xf-petal--d${petal.depth}`}
          style={{
            left: petal.left,
            width: petal.size,
            height: petal.size * 1.35,
            opacity: petal.opacity,
            animationDuration: `${petal.duration.toFixed(1)}s`,
            animationDelay: `${petal.delay.toFixed(1)}s`,
            '--petal-sway': petal.sway,
            '--petal-spin': petal.spin,
          }}
        />
      ))}
    </div>
  );
}

/** Flowers arranged along a heart curve, used for the proposal celebration. */
export function HeartFlowers({ active = true, tone = 'rose', size = 24, count = 26, className = '' }) {
  const visible = usePageVisibility();
  const flowers = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => {
        const t = (index / count) * Math.PI * 2;
        const x = 16 * Math.sin(t) ** 3;
        const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        return {
          left: `${(50 + x * 2.3).toFixed(2)}%`,
          top: `${(46 - y * 2.3).toFixed(2)}%`,
          size: index % 4 === 0 ? size * 1.25 : size,
          delay: index * 0.045,
          kind: index % 5 === 0 ? 'blossom' : 'rose',
          tone,
          rotate: (index * 37) % 360,
        };
      }),
    [count, size, tone],
  );

  if (!active) return null;

  return (
    <div className={`xf-heart${visible ? '' : ' is-paused'}${className ? ` ${className}` : ''}`} aria-hidden="true">
      {flowers.map((flower, index) => (
        <Flower key={index} {...flower} className="xf-heart__flower" />
      ))}
    </div>
  );
}

/** One-off celebration: flowers ring out from the centre. */
export function BloomBurst({ active = true, tone = 'rose', count = 12, className = '' }) {
  const visible = usePageVisibility();
  const flowers = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => {
        const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
        const radius = 30 + (index % 3) * 9 + (index % 2) * 4;
        return {
          left: `${(50 + Math.cos(angle) * radius).toFixed(2)}%`,
          top: `${(50 + Math.sin(angle) * radius * 0.82).toFixed(2)}%`,
          size: 22 + (index % 4) * 7,
          delay: 0.05 + index * 0.055,
          kind: index % 3 === 0 ? 'blossom' : 'rose',
          tone,
          rotate: (index * 29) % 360,
        };
      }),
    [count, tone],
  );

  if (!active) return null;

  return (
    <div className={`xf-burst${visible ? '' : ' is-paused'}${className ? ` ${className}` : ''}`} aria-hidden="true">
      {flowers.map((flower, index) => (
        <Flower key={index} {...flower} className="xf-burst__flower" />
      ))}
    </div>
  );
}

/** Small floral frame for letters and cards: two blooms in each corner. */
export function FlowerFrame({ active = true, tone = 'blush', className = '' }) {
  const visible = usePageVisibility();
  if (!active) return null;

  const corners = [
    { key: 'tl', flowers: [{ size: 38, delay: 0.05 }, { size: 26, delay: 0.18, kind: 'blossom', rotate: 40 }] },
    { key: 'tr', flowers: [{ size: 32, delay: 0.12, rotate: 18 }, { size: 48, delay: 0.24 }] },
    { key: 'bl', flowers: [{ size: 44, delay: 0.16, rotate: -24 }, { size: 24, delay: 0.28, kind: 'daisy' }] },
    { key: 'br', flowers: [{ size: 34, delay: 0.1, rotate: 30 }, { size: 26, delay: 0.3, kind: 'blossom' }] },
  ];

  return (
    <div className={`xf-frame${visible ? '' : ' is-paused'}${className ? ` ${className}` : ''}`} aria-hidden="true">
      {corners.map((corner) =>
        corner.flowers.map((flower, index) => (
          <Flower
            key={`${corner.key}-${index}`}
            tone={tone}
            {...flower}
            className={`xf-frame__flower xf-frame__flower--${corner.key}-${index}`}
          />
        )),
      )}
    </div>
  );
}
