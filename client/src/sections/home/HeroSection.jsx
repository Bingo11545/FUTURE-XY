import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { APP_DESCRIPTION, Button } from '@futurexy/shared';
import { useFinePointer, useReducedMotion } from '../../hooks/useReducedMotion.js';
import { HeroTerminal } from '../../components/fx/HeroTerminal.jsx';

const CENTER = 260;
const RADIUS = 132;

const LATITUDES = [-84, -42, 0, 42, 84].map((offset) => {
  const rx = Math.sqrt(RADIUS * RADIUS - offset * offset);
  return { key: offset, cy: CENTER + offset, rx, ry: rx * 0.17, opacity: offset === 0 ? 0.24 : 0.15 };
});

const MERIDIANS = [
  { rx: 132, opacity: 0.2 },
  { rx: 100, opacity: 0.15 },
  { rx: 64, opacity: 0.12 },
  { rx: 26, opacity: 0.09 },
];

const CONNECTIONS = [
  { d: 'M198 148 C 160 120 122 118 92 138', x: 88, y: 140, delay: '-1s' },
  { d: 'M330 154 C 372 128 414 132 442 158', x: 446, y: 160, delay: '-2.4s' },
  { d: 'M388 292 C 424 306 446 336 452 374', x: 454, y: 380, delay: '-0.6s' },
  { d: 'M322 372 C 342 412 372 436 414 438', x: 420, y: 438, delay: '-3.2s' },
  { d: 'M176 366 C 150 400 122 416 88 414', x: 82, y: 414, delay: '-1.8s' },
  { d: 'M134 246 C 100 236 76 208 68 176', x: 64, y: 172, delay: '-2.9s' },
];

const PARTICLES = [
  { x: 78, y: 118, r: 1.6, delay: '-1s', duration: '9s' },
  { x: 132, y: 72, r: 1.2, delay: '-3s', duration: '11s' },
  { x: 404, y: 96, r: 1.9, delay: '-5s', duration: '10s' },
  { x: 452, y: 168, r: 1.3, delay: '-2s', duration: '12s' },
  { x: 470, y: 300, r: 1.7, delay: '-6s', duration: '9s' },
  { x: 420, y: 420, r: 1.2, delay: '-4s', duration: '13s' },
  { x: 330, y: 470, r: 1.6, delay: '-7s', duration: '11s' },
  { x: 190, y: 452, r: 1.4, delay: '-2.5s', duration: '10s' },
  { x: 86, y: 360, r: 1.8, delay: '-8s', duration: '12s' },
  { x: 62, y: 250, r: 1.2, delay: '-5.5s', duration: '9s' },
  { x: 212, y: 60, r: 1.5, delay: '-3.5s', duration: '11s' },
  { x: 356, y: 344, r: 1.1, delay: '-6.5s', duration: '10s' },
];

function HeroAtmosphere() {
  return (
    <div className="hero-atmosphere" aria-hidden="true">
      <div className="hero-glow">
        <span className="hero-orb hero-orb--a" />
        <span className="hero-orb hero-orb--b" />
        <span className="hero-orb hero-orb--c" />
      </div>
      <span className="hero__floor" />
      <span className="hero__scrim" />
      <span className="hero__cursor-light" />
    </div>
  );
}

function CyberWorld() {
  return (
    <svg
      className="cyber-world"
      viewBox="0 0 520 520"
      role="img"
      aria-label="Holographic globe with orbiting rings, connected network nodes and drifting data points"
    >
      <defs>
        <radialGradient id="cyberHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.3" />
          <stop offset="45%" stopColor="#3b82f6" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cyberGlobeFill" cx="38%" cy="30%" r="76%">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.22" />
          <stop offset="55%" stopColor="#1d4ed8" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#050816" stopOpacity="0.04" />
        </radialGradient>
        <linearGradient id="cyberStroke" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="55%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#8b5cf6" />
        </linearGradient>
        <linearGradient id="cyberSweep" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0" />
          <stop offset="50%" stopColor="#22d3ee" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
        </linearGradient>
        <clipPath id="cyberClip">
          <circle cx="260" cy="260" r={RADIUS} />
        </clipPath>
      </defs>

      <circle className="cyber-world__halo" cx="260" cy="260" r="232" fill="url(#cyberHalo)" />

      <g className="cyber-world__ringplane">
        <g className="cyber-orbit cyber-orbit--a">
          <ellipse
            cx="260"
            cy="260"
            rx="202"
            ry="70"
            fill="none"
            stroke="url(#cyberStroke)"
            strokeOpacity="0.3"
            strokeDasharray="3 10"
          />
        </g>
        <g className="cyber-orbit cyber-orbit--b">
          <ellipse
            cx="260"
            cy="260"
            rx="178"
            ry="178"
            transform="rotate(-26 260 260)"
            fill="none"
            stroke="rgba(125, 211, 252, 0.2)"
            strokeDasharray="1 9"
          />
        </g>
        <g className="cyber-orbit cyber-orbit--c">
          <ellipse
            cx="260"
            cy="260"
            rx="212"
            ry="44"
            transform="rotate(-16 260 260)"
            fill="none"
            stroke="rgba(139, 92, 246, 0.22)"
          />
        </g>
      </g>

      <g className="cyber-world__globe">
        <circle
          cx="260"
          cy="260"
          r={RADIUS}
          fill="url(#cyberGlobeFill)"
          stroke="url(#cyberStroke)"
          strokeOpacity="0.6"
        />

        <g className="cyber-world__grid" clipPath="url(#cyberClip)">
          {MERIDIANS.map((meridian) => (
            <ellipse
              key={meridian.rx}
              cx="260"
              cy="260"
              rx={meridian.rx}
              ry={RADIUS}
              fill="none"
              stroke="rgba(125, 211, 252, 0.9)"
              strokeOpacity={meridian.opacity}
            />
          ))}
          {LATITUDES.map((latitude) => (
            <ellipse
              key={latitude.key}
              cx="260"
              cy={latitude.cy}
              rx={latitude.rx}
              ry={latitude.ry}
              fill="none"
              stroke="rgba(125, 211, 252, 0.9)"
              strokeOpacity={latitude.opacity}
            />
          ))}
          <rect
            className="cyber-world__sweep"
            x="118"
            y="60"
            width="284"
            height="96"
            fill="url(#cyberSweep)"
          />
        </g>

        <circle cx="260" cy="260" r={RADIUS} fill="none" stroke="url(#cyberStroke)" strokeOpacity="0.7" />
        <path
          d="M152 178 A 132 132 0 0 1 366 196"
          fill="none"
          stroke="#a5f3fc"
          strokeOpacity="0.45"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M372 330 A 132 132 0 0 1 186 388"
          fill="none"
          stroke="#8b5cf6"
          strokeOpacity="0.3"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>

      <g className="cyber-world__net">
        {CONNECTIONS.map((connection) => (
          <g key={connection.d}>
            <path d={connection.d} fill="none" stroke="url(#cyberStroke)" strokeOpacity="0.32" />
            <circle cx={connection.x} cy={connection.y} r="8" fill="rgba(34, 211, 238, 0.1)" />
            <circle
              className="cyber-node"
              cx={connection.x}
              cy={connection.y}
              r="3.2"
              fill="#67e8f9"
              style={{ '--p': connection.delay }}
            />
          </g>
        ))}

        {PARTICLES.map((particle) => (
          <circle
            key={`${particle.x}-${particle.y}`}
            className="cyber-particle"
            cx={particle.x}
            cy={particle.y}
            r={particle.r}
            fill="#7dd3fc"
            style={{ '--dur': particle.duration, '--delay': particle.delay }}
          />
        ))}
      </g>
    </svg>
  );
}

/** Hero-only pointer parallax, reusing the global cursor listener for the light. */
function useHeroParallax(stageRef) {
  const reduced = useReducedMotion();
  const finePointer = useFinePointer();

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !finePointer || reduced) return undefined;

    // The layers carry their own CSS transitions, so writing the target values
    // directly is smooth without a per-frame JavaScript loop.
    const setOffset = (x, y) => {
      stage.style.setProperty('--hero-px', x.toFixed(3));
      stage.style.setProperty('--hero-py', y.toFixed(3));
    };

    const onPointerMove = (event) => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      setOffset(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)));
    };

    const onPointerLeave = () => setOffset(0, 0);

    stage.addEventListener('pointermove', onPointerMove, { passive: true });
    stage.addEventListener('pointerleave', onPointerLeave);

    return () => {
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerleave', onPointerLeave);
      stage.style.removeProperty('--hero-px');
      stage.style.removeProperty('--hero-py');
    };
  }, [finePointer, reduced, stageRef]);

  // Pause every decorative loop while the hero is outside the viewport.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof IntersectionObserver !== 'function') return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) stage.classList.toggle('is-hero-paused', !entry.isIntersecting);
      },
      { rootMargin: '80px' },
    );

    observer.observe(stage);
    return () => observer.disconnect();
  }, [stageRef]);
}

export function HeroSection() {
  const stageRef = useRef(null);
  useHeroParallax(stageRef);

  return (
    <section className="hero" ref={stageRef} aria-labelledby="hero-title">
      <HeroAtmosphere />

      <div className="container hero__grid">
        <div className="hero__content">
          <span className="eyebrow anim-rise" style={{ '--delay': '60ms' }}>
            DIGITAL SERVICES &amp; DIGITAL PRODUCTS
          </span>

          <h1 className="hero__title anim-rise" id="hero-title" style={{ '--delay': '150ms' }}>
            Building Digital Experiences for the <span>Future.</span>
          </h1>

          <p className="hero__lead anim-rise" style={{ '--delay': '260ms' }}>
            {APP_DESCRIPTION}
          </p>

          <div className="hero__actions anim-rise" style={{ '--delay': '360ms' }}>
            <Button as={Link} to="/services" size="lg">
              Explore Services
              <ArrowRight size={16} aria-hidden="true" />
            </Button>
            <Button as={Link} to="/projects" variant="secondary" size="lg">
              View Our Projects
            </Button>
          </div>

          <dl className="hero__meta anim-rise" style={{ '--delay': '460ms' }}>
            <div>
              <dt>Focus</dt>
              <dd>Websites, growth &amp; purchases</dd>
            </div>
            <div>
              <dt>Stack</dt>
              <dd>React · Node · MongoDB</dd>
            </div>
            <div>
              <dt>Support</dt>
              <dd>Telegram &amp; WhatsApp</dd>
            </div>
          </dl>
        </div>

        <div className="hero__stage anim-scale" style={{ '--delay': '220ms' }}>
          <CyberWorld />

          <div className="cyber-panels" aria-hidden="true">
            <div className="cyber-panel cyber-panel--a">
              <span>01 / WEB</span>
              <strong>infrastructure</strong>
            </div>
            <div className="cyber-panel cyber-panel--b">
              <span>02 / GROWTH</span>
              <strong>visibility</strong>
            </div>
            <div className="cyber-panel cyber-panel--c">
              <span>03 / AUTOMATION</span>
              <strong>workflows</strong>
            </div>
          </div>

          <HeroTerminal />
        </div>
      </div>

      <span className="hero__divider" aria-hidden="true" />
    </section>
  );
}
