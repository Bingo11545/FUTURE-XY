import { useEffect, useRef, useState } from 'react';
import { Flag, Pause, Play, RotateCcw, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { Confetti } from '../gifts/effects.jsx';
import { usePageVisibility } from '../gifts/useSceneMotion.js';
import { playGennaSfx } from './gennaSfx.js';
import {
  BALL_R,
  CENTER,
  FIELD,
  GENNA_DIFFICULTIES,
  GOAL_HALF,
  GOAL_TOP,
  H,
  SWING_TIME,
  W,
  YOU_COLORS,
  clamp,
  createGame,
  createInput,
  formatTime,
  matchOutcome,
  resolveGoal,
  stepGame,
} from './gennaEngine.js';

/**
 * Genna Chewata: the drawing and controls for the Genna stick game. The rules
 * live in gennaEngine.js.
 */

/* ------------------------------------------------------------------ */
/* Drawing                                                             */
/* ------------------------------------------------------------------ */

const STARS = [
  [0.06, 0.18, 1.6], [0.14, 0.52, 1.1], [0.21, 0.3, 1.8], [0.29, 0.12, 1.2], [0.36, 0.46, 1.5],
  [0.44, 0.22, 1.1], [0.52, 0.38, 1.7], [0.6, 0.14, 1.3], [0.68, 0.44, 1.2], [0.76, 0.2, 1.8],
  [0.84, 0.4, 1.3], [0.91, 0.16, 1.5], [0.96, 0.34, 1.1], [0.1, 0.4, 1.0], [0.57, 0.08, 1.0],
];

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

const easeOutCubic = (t) => 1 - (1 - t) ** 3;

function drawBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.top);
  sky.addColorStop(0, '#071120');
  sky.addColorStop(0.65, '#122a44');
  sky.addColorStop(1, '#1f3a3c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, FIELD.top);

  ctx.fillStyle = 'rgba(255, 240, 200, 0.14)';
  ctx.beginPath();
  ctx.arc(830, 34, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 240, 200, 0.92)';
  ctx.beginPath();
  ctx.arc(830, 34, 15, 0, Math.PI * 2);
  ctx.fill();

  STARS.forEach(([fx, fy, r], index) => {
    ctx.globalAlpha = 0.5 + 0.45 * Math.sin(time * 1.8 + index * 1.3);
    ctx.fillStyle = '#fff3c9';
    ctx.beginPath();
    ctx.arc(fx * W, fy * FIELD.top * 0.9, r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  // highland hills
  ctx.fillStyle = '#12251f';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.top);
  ctx.quadraticCurveTo(120, 50, 250, 70);
  ctx.quadraticCurveTo(380, 86, 500, 58);
  ctx.quadraticCurveTo(640, 30, 760, 66);
  ctx.quadraticCurveTo(880, 92, W, 56);
  ctx.lineTo(W, FIELD.top);
  ctx.closePath();
  ctx.fill();

  // tukul silhouettes with warm windows
  const huts = [[150, 26], [330, 21], [610, 23], [790, 28]];
  huts.forEach(([hx, s], index) => {
    ctx.fillStyle = '#0b1a17';
    ctx.fillRect(hx - s * 1.15, FIELD.top - s * 0.75, s * 2.3, s * 0.75);
    ctx.beginPath();
    ctx.moveTo(hx - s * 1.55, FIELD.top - s * 0.72);
    ctx.lineTo(hx, FIELD.top - s * 1.7);
    ctx.lineTo(hx + s * 1.55, FIELD.top - s * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(255, 178, 74, ${0.62 + 0.22 * Math.sin(time * 2 + index)})`;
    ctx.fillRect(hx - s * 0.16, FIELD.top - s * 0.5, s * 0.32, s * 0.3);
  });

  ctx.fillStyle = 'rgba(242, 193, 78, 0.55)';
  ctx.fillRect(0, FIELD.top - 2, W, 3);
}

function drawField(ctx) {
  const fw = FIELD.right - FIELD.left;
  const fh = FIELD.bottom - FIELD.top;

  const base = ctx.createLinearGradient(0, FIELD.top, 0, FIELD.bottom);
  base.addColorStop(0, '#2a4a33');
  base.addColorStop(0.55, '#315539');
  base.addColorStop(1, '#284430');
  ctx.fillStyle = base;
  roundedRect(ctx, FIELD.left, FIELD.top, fw, fh, 20);
  ctx.fill();

  ctx.save();
  roundedRect(ctx, FIELD.left, FIELD.top, fw, fh, 20);
  ctx.clip();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.028)';
  for (let x = FIELD.left; x < FIELD.right; x += 96) {
    ctx.fillRect(x, FIELD.top, 48, fh);
  }

  const glow = ctx.createRadialGradient(CENTER.x, CENTER.y, 30, CENTER.x, CENTER.y, 330);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.15)');
  glow.addColorStop(1, 'rgba(255, 214, 130, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(FIELD.left, FIELD.top, fw, fh);
  ctx.restore();

  ctx.strokeStyle = 'rgba(244, 235, 208, 0.55)';
  ctx.lineWidth = 3;
  roundedRect(ctx, FIELD.left, FIELD.top, fw, fh, 20);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(CENTER.x, FIELD.top);
  ctx.lineTo(CENTER.x, FIELD.bottom);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 74, 0, Math.PI * 2);
  ctx.stroke();

  // the starting hole dug by the captains
  ctx.fillStyle = '#20301f';
  ctx.beginPath();
  ctx.ellipse(CENTER.x, CENTER.y, 14, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9a16b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(CENTER.x, CENTER.y, 14, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawGoal(ctx, side, time) {
  const leftSide = side === 'left';
  const x = leftSide ? FIELD.left : FIELD.right;
  const dir = leftSide ? -1 : 1;
  const zoneX = leftSide ? FIELD.left - 30 : FIELD.right;

  ctx.fillStyle = leftSide ? 'rgba(207, 58, 46, 0.3)' : 'rgba(242, 193, 78, 0.32)';
  ctx.fillRect(zoneX, GOAL_TOP, 30, GOAL_HALF * 2);

  ctx.fillStyle = '#c8995a';
  ctx.fillRect(x - 6, GOAL_TOP - 6, 12, GOAL_HALF * 2 + 12);
  ctx.strokeStyle = 'rgba(30, 20, 12, 0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 6, GOAL_TOP - 6, 12, GOAL_HALF * 2 + 12);

  // green, yellow and red ribbon on the posts
  ['#2f9e44', '#f2c14e', '#cf3a2e'].forEach((color, index) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + dir * 8, GOAL_TOP - 22 + index * 8, dir * 20, 7);
  });

  ctx.globalAlpha = 0.16 + 0.1 * Math.sin(time * 3 + (leftSide ? 0 : 1.4));
  ctx.fillStyle = leftSide ? '#cf3a2e' : '#f2c14e';
  ctx.fillRect(zoneX, GOAL_TOP, 30, GOAL_HALF * 2);
  ctx.globalAlpha = 1;
}

const LOOKS = {
  you: { band: '#f2c14e' },
  mate: { band: '#2f9e44' },
  rival: { band: '#cf3a2e' },
};

function drawStick(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y - 2);
  ctx.rotate(angle);
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(30, 20, 12, 0.55)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(36, 0);
  ctx.stroke();
  ctx.strokeStyle = '#e0ad66';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(36, 0);
  ctx.stroke();
  ctx.strokeStyle = '#d29a52';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.quadraticCurveTo(46, -2, 46, -12);
  ctx.stroke();
  ctx.restore();
}

function drawPlayer(ctx, entity, look, time, isYou) {
  const bob = Math.sin(time * 8 + entity.x * 0.02) * 1.4;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(entity.x, entity.y + entity.r * 0.72, entity.r, entity.r * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isYou) {
    ctx.strokeStyle = 'rgba(242, 193, 78, 0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(entity.x, entity.y + entity.r * 0.72, entity.r * 1.16, entity.r * 0.56, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const face = Math.atan2(entity.faceY, entity.faceX);
  const swinging = entity.swing > 0;
  const progress = swinging ? 1 - entity.swing / SWING_TIME : 0;
  const stickAngle = face - 2.25 + (swinging ? easeOutCubic(progress) * 2.9 : 0);
  drawStick(ctx, entity.x, entity.y + bob, stickAngle);

  ctx.save();
  ctx.translate(entity.x, entity.y + bob);

  // white netela robe
  ctx.fillStyle = '#faf4e4';
  ctx.strokeStyle = 'rgba(50, 36, 22, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-10, -16);
  ctx.quadraticCurveTo(-20, 2, -15, 19);
  ctx.quadraticCurveTo(0, 25, 15, 19);
  ctx.quadraticCurveTo(20, 2, 10, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // green, yellow and red border stripes
  ['#2f9e44', '#f2c14e', '#cf3a2e'].forEach((color, index) => {
    ctx.fillStyle = color;
    ctx.fillRect(-14.5 + index * 0.5, 1 + index * 3.4, 29 - index, 2.4);
  });

  // head and hair
  ctx.fillStyle = '#8a5a3a';
  ctx.beginPath();
  ctx.arc(0, -24, 9.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1f1612';
  ctx.beginPath();
  ctx.arc(0, -25.5, 9.7, Math.PI * 1.02, Math.PI * 1.98);
  ctx.fill();

  // team headband
  ctx.fillStyle = look.band;
  ctx.fillRect(-9.4, -22.6, 18.8, 3.2);

  ctx.restore();
}

function drawBall(ctx, ball) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 11, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const gradient = ctx.createRadialGradient(ball.x - 4, ball.y - 5, 2, ball.x, ball.y, BALL_R + 1);
  gradient.addColorStop(0, '#f0c07a');
  gradient.addColorStop(0.6, '#c48a4c');
  gradient.addColorStop(1, '#7d5129');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(50, 30, 14, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(ball.x, ball.y);
  ctx.rotate(ball.spin);
  ctx.strokeStyle = 'rgba(70, 42, 18, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 1.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 3, 8, 0.6, 0, Math.PI * 1.2);
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, g) {
  g.particles.forEach((p) => {
    const alpha = clamp(p.life / p.max, 0, 1);
    ctx.save();
    ctx.globalAlpha = p.dust ? alpha * 0.55 : alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.dust) {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
    }
    ctx.restore();
  });
  ctx.globalAlpha = 1;
}

function drawBanner(ctx, g) {
  if (g.banner.timer <= 0 || !g.banner.text) return;
  const alpha = Math.min(1, g.banner.timer / 0.4);
  const pop = 1 + Math.max(0, g.banner.timer - 1.2) * 0.3;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(CENTER.x, CENTER.y - 40);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 46px "Segoe UI", system-ui, sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(8, 20, 14, 0.85)';
  ctx.strokeText(g.banner.text, 0, 0);
  ctx.fillStyle = '#ffd166';
  ctx.fillText(g.banner.text, 0, 0);
  ctx.restore();
}

/** Draw the whole match and remember the letterbox for pointer input. */
function renderGame(canvas, g, viewRef) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  const bw = Math.round(w * dpr);
  const bh = Math.round(h * dpr);
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
  }
  const scale = Math.min(w / W, h / H);
  const offsetX = (w - W * scale) / 2;
  const offsetY = (h - H * scale) / 2;
  if (viewRef) viewRef.current = { scale, offsetX, offsetY };

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#08140f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);

  const time = g.elapsed;
  drawBackdrop(ctx, time);
  drawField(ctx);
  drawGoal(ctx, 'left', time);
  drawGoal(ctx, 'right', time);
  drawParticles(ctx, g);
  drawPlayer(ctx, g.mate, LOOKS.mate, time, false);
  g.rivals.forEach((rival) => drawPlayer(ctx, rival, LOOKS.rival, time, false));
  drawPlayer(ctx, g.you, LOOKS.you, time, true);
  drawBall(ctx, g.ball);
  drawBanner(ctx, g);
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export function GennaGame({ open, onClose, onCelebrate, sfxMuted = false, onToggleSfx }) {
  const [difficulty, setDifficulty] = useState('normal');
  const [phase, setPhase] = useState('idle');
  const [result, setResult] = useState(null);
  const [score, setScore] = useState({ you: 0, rival: 0 });
  const [timeLeft, setTimeLeft] = useState(GENNA_DIFFICULTIES.normal.time);

  const visible = usePageVisibility();

  const canvasRef = useRef(null);
  const panelRef = useRef(null);
  const knobRef = useRef(null);
  const joystickRef = useRef(null);

  const gameRef = useRef(null);
  const viewRef = useRef(null);
  const difficultyRef = useRef(difficulty);
  const phaseRef = useRef('idle');
  const finishedRef = useRef(false);
  const lastSecondRef = useRef(0);
  const inputRef = useRef(createInput());
  const joyPointerRef = useRef(null);
  const canvasPointerRef = useRef(null);

  difficultyRef.current = difficulty;

  const onCloseRef = useRef(onClose);
  const onCelebrateRef = useRef(onCelebrate);
  const onToggleSfxRef = useRef(onToggleSfx);
  onCloseRef.current = onClose;
  onCelebrateRef.current = onCelebrate;
  onToggleSfxRef.current = onToggleSfx;

  const applyPhase = (next) => {
    phaseRef.current = next;
    setPhase(next);
  };

  const clearInput = () => {
    const input = inputRef.current;
    input.keys.clear();
    input.joyX = 0;
    input.joyY = 0;
    input.pointing = false;
    input.swing = false;
    joyPointerRef.current = null;
    canvasPointerRef.current = null;
    if (knobRef.current) knobRef.current.style.transform = 'translate(-50%, -50%)';
  };

  const prepareMatch = (diffKey, autoStart) => {
    const cfg = GENNA_DIFFICULTIES[diffKey];
    const g = createGame(cfg);
    g.banner = { text: autoStart ? 'Melkam Genna!' : '', timer: autoStart ? 1.2 : 0 };
    gameRef.current = g;
    finishedRef.current = false;
    lastSecondRef.current = cfg.time;
    setScore({ you: 0, rival: 0 });
    setTimeLeft(cfg.time);
    setResult(null);
    clearInput();
    applyPhase(autoStart ? 'playing' : 'idle');
  };

  const finalize = (outcome) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    applyPhase('over');
    setResult(outcome);
    if (outcome === 'won') {
      playGennaSfx('win');
      onCelebrateRef.current?.();
    } else if (outcome === 'lost') {
      playGennaSfx('lose');
    } else {
      playGennaSfx('whistle');
    }
  };

  const handleGoal = (side) => {
    const g = gameRef.current;
    if (!g) return;
    const cfg = GENNA_DIFFICULTIES[difficultyRef.current];
    const outcome = resolveGoal(g, cfg, side);
    setScore({ ...g.score });
    playGennaSfx(side === 'you' ? 'goal' : 'rival');
    if (outcome) finalize(outcome);
  };

  const handleGoalRef = useRef(handleGoal);
  const finalizeRef = useRef(finalize);
  const prepareMatchRef = useRef(prepareMatch);
  const togglePauseRef = useRef(() => {});
  handleGoalRef.current = handleGoal;
  finalizeRef.current = finalize;
  prepareMatchRef.current = prepareMatch;

  const togglePause = () => {
    if (phaseRef.current === 'playing') {
      applyPhase('paused');
      playGennaSfx('click');
    } else if (phaseRef.current === 'paused') {
      applyPhase('playing');
      playGennaSfx('click');
    }
  };
  togglePauseRef.current = togglePause;

  const startMatch = () => {
    playGennaSfx('start');
    prepareMatch(difficultyRef.current, true);
  };

  const finishNow = () => {
    const g = gameRef.current;
    if (!g || phaseRef.current === 'idle' || phaseRef.current === 'over') return;
    finalize(matchOutcome(g));
  };

  const changeDifficulty = (event) => {
    const next = event.target.value;
    setDifficulty(next);
    difficultyRef.current = next;
    if (phaseRef.current === 'over') {
      prepareMatch(next, false);
    } else {
      setTimeLeft(GENNA_DIFFICULTIES[next].time);
    }
  };

  /* Reset the match each time the panel opens, and lock the page scroll. */
  useEffect(() => {
    if (!open) return undefined;
    prepareMatchRef.current(difficultyRef.current, false);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => panelRef.current?.focus?.(), 80);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(focusTimer);
      clearInput();
    };
  }, [open]);

  /* Keyboard controls: move, strike, pause, close. */
  useEffect(() => {
    if (!open) return undefined;
    const KEY_MAP = {
      ArrowLeft: 'left',
      KeyA: 'left',
      ArrowRight: 'right',
      KeyD: 'right',
      ArrowUp: 'up',
      KeyW: 'up',
      ArrowDown: 'down',
      KeyS: 'down',
    };

    const onKeyDown = (event) => {
      const target = event.target;
      const tag = target && target.tagName ? target.tagName : '';
      if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;
      const input = inputRef.current;

      if (KEY_MAP[event.code]) {
        if (phaseRef.current === 'playing') event.preventDefault();
        input.keys.add(KEY_MAP[event.code]);
        return;
      }
      if (event.code === 'Space' || event.code === 'Enter') {
        if (tag === 'BUTTON' || tag === 'A') return;
        event.preventDefault();
        if (phaseRef.current === 'playing') input.swing = true;
        return;
      }
      if (event.code === 'KeyP') {
        if (phaseRef.current === 'playing' || phaseRef.current === 'paused') {
          event.preventDefault();
          togglePauseRef.current?.();
        }
        return;
      }
      if (event.code === 'Escape') {
        event.preventDefault();
        if (phaseRef.current === 'playing') togglePauseRef.current?.();
        else onCloseRef.current?.();
        return;
      }
      if (event.code === 'KeyM' && onToggleSfxRef.current) {
        onToggleSfxRef.current();
      }
    };

    const onKeyUp = (event) => {
      if (KEY_MAP[event.code]) inputRef.current.keys.delete(KEY_MAP[event.code]);
    };
    const onBlur = () => {
      inputRef.current.keys.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      inputRef.current.keys.clear();
    };
  }, [open]);

  /* The match loop runs only while playing and while the tab is visible. */
  useEffect(() => {
    if (!open || phase !== 'playing' || !visible) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let raf = 0;
    let last = performance.now();

    const loop = (now) => {
      const g = gameRef.current;
      if (!g || phaseRef.current !== 'playing' || finishedRef.current) return;
      const dt = Math.min(0.034, Math.max(0.001, (now - last) / 1000));
      last = now;
      const cfg = GENNA_DIFFICULTIES[difficultyRef.current];

      const events = stepGame(g, cfg, inputRef.current, dt);
      for (const event of events) {
        if (event.type === 'goal') {
          handleGoalRef.current(event.side);
          if (phaseRef.current !== 'playing' || finishedRef.current) {
            renderGame(canvas, g, viewRef);
            return;
          }
        }
      }

      if (g.timeLeft <= 0) {
        finalizeRef.current(matchOutcome(g));
        renderGame(canvas, g, viewRef);
        return;
      }

      const whole = Math.max(0, Math.ceil(g.timeLeft));
      if (whole !== lastSecondRef.current) {
        lastSecondRef.current = whole;
        setTimeLeft(whole);
      }

      renderGame(canvas, g, viewRef);
      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [open, phase, visible]);

  /* Draw the resting frame on pause, on the result screen and on resize. */
  useEffect(() => {
    if (!open) return undefined;
    const canvas = canvasRef.current;
    const draw = () => {
      const g = gameRef.current;
      if (!canvas || !g) return;
      renderGame(canvas, g, viewRef);
    };
    draw();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [open, phase, result]);

  /* ---- Joystick ---- */
  const updateJoystick = (event) => {
    const pad = joystickRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const max = rect.width * 0.34;
    let dx = event.clientX - centerX;
    let dy = event.clientY - centerY;
    const d = Math.hypot(dx, dy);
    if (d > max) {
      dx = (dx / d) * max;
      dy = (dy / d) * max;
    }
    if (knobRef.current) {
      knobRef.current.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    }
    inputRef.current.joyX = dx / max;
    inputRef.current.joyY = dy / max;
  };

  const onJoyDown = (event) => {
    if (phaseRef.current !== 'playing') return;
    event.preventDefault();
    joyPointerRef.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* older browsers */
    }
    updateJoystick(event);
  };
  const onJoyMove = (event) => {
    if (joyPointerRef.current !== event.pointerId) return;
    event.preventDefault();
    updateJoystick(event);
  };
  const onJoyEnd = (event) => {
    if (joyPointerRef.current !== event.pointerId) return;
    joyPointerRef.current = null;
    inputRef.current.joyX = 0;
    inputRef.current.joyY = 0;
    if (knobRef.current) knobRef.current.style.transform = 'translate(-50%, -50%)';
  };

  /* ---- Hold on the field to move toward that spot ---- */
  const pointFromEvent = (event) => {
    const canvas = canvasRef.current;
    const view = viewRef.current;
    if (!canvas || !view) return;
    const rect = canvas.getBoundingClientRect();
    const worldX = (event.clientX - rect.left - view.offsetX) / view.scale;
    const worldY = (event.clientY - rect.top - view.offsetY) / view.scale;
    inputRef.current.px = clamp(worldX, FIELD.left, FIELD.right);
    inputRef.current.py = clamp(worldY, FIELD.top, FIELD.bottom);
    inputRef.current.pointing = true;
  };
  const onCanvasDown = (event) => {
    if (phaseRef.current !== 'playing') return;
    event.preventDefault();
    canvasPointerRef.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* older browsers */
    }
    pointFromEvent(event);
  };
  const onCanvasMove = (event) => {
    if (canvasPointerRef.current !== event.pointerId) return;
    pointFromEvent(event);
  };
  const onCanvasEnd = (event) => {
    if (canvasPointerRef.current !== event.pointerId) return;
    canvasPointerRef.current = null;
    inputRef.current.pointing = false;
  };

  const strike = () => {
    if (phaseRef.current === 'playing') inputRef.current.swing = true;
  };

  if (!open) return null;

  const cfg = GENNA_DIFFICULTIES[difficulty];
  const playing = phase === 'playing';
  const paused = phase === 'paused';
  const over = phase === 'over';
  const idle = phase === 'idle';

  return (
    <div className="gn-game" role="dialog" aria-modal="true" aria-label="Genna stick game">
      <div className={`gn-game__panel${playing ? '' : ' has-overlay'}`} ref={panelRef} tabIndex={-1}>
        <div className="gn-game__head">
          <div className="gn-game__brand">
            <span className="gn-am" lang="am">የገና ጨዋታ</span>
            <span className="gn-game__brand-en">Genna Chewata</span>
          </div>

          <div className="gn-score" role="status" aria-live="polite">
            <span className="gn-score__team gn-score__team--you">You</span>
            <strong>{score.you}</strong>
            <span className="gn-score__sep" aria-hidden="true">:</span>
            <strong>{score.rival}</strong>
            <span className="gn-score__team gn-score__team--rival">Rivals</span>
          </div>

          <span
            className={`gn-timer${playing && timeLeft <= 10 ? ' is-low' : ''}`}
            role="timer"
            aria-label={`${timeLeft} seconds left`}
          >
            {formatTime(timeLeft)}
          </span>

          <div className="gn-game__tools">
            <label className="gn-diff">
              <span>Level</span>
              <select
                value={difficulty}
                onChange={changeDifficulty}
                disabled={playing || paused}
                aria-label="Difficulty level"
              >
                {Object.entries(GENNA_DIFFICULTIES).map(([key, item]) => (
                  <option key={key} value={key}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              className="gn-icon-btn"
              onClick={() => onToggleSfxRef.current?.()}
              aria-pressed={sfxMuted}
              aria-label={sfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
              title={sfxMuted ? 'Sound effects off' : 'Sound effects on'}
            >
              {sfxMuted ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
            </button>

            {playing || paused ? (
              <button
                type="button"
                className="gn-tool-btn"
                onClick={togglePause}
                aria-label={playing ? 'Pause match' : 'Resume match'}
                title={playing ? 'Pause match' : 'Resume match'}
              >
                {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
                <span>{playing ? 'Pause' : 'Resume'}</span>
              </button>
            ) : null}

            <button
              type="button"
              className="gn-tool-btn"
              onClick={startMatch}
              aria-label="Restart match"
              title="Restart match"
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Restart</span>
            </button>

            <button
              type="button"
              className="gn-tool-btn"
              onClick={finishNow}
              disabled={idle || over}
              aria-label="Finish match"
              title="Finish match"
            >
              <Flag size={14} aria-hidden="true" />
              <span>Finish</span>
            </button>

            <button
              type="button"
              className="gn-icon-btn gn-icon-btn--close"
              onClick={() => onCloseRef.current?.()}
              aria-label="Close game and return to the village"
              title="Back to the village"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="gn-game__stage">
          <canvas
            ref={canvasRef}
            className="gn-canvas"
            role="img"
            aria-label="Genna playing field: your team attacks the gold goal on the right, the rivals attack the red goal on the left."
            onPointerDown={onCanvasDown}
            onPointerMove={onCanvasMove}
            onPointerUp={onCanvasEnd}
            onPointerCancel={onCanvasEnd}
            onPointerLeave={onCanvasEnd}
          />

          {idle ? (
            <div className="gn-game__overlay">
              <div className="gn-game__card">
                <span className="gn-kicker">Ye Genna Chewata · የገና ጨዋታ</span>
                <h2 className="gn-game__heading">Play the Genna stick game</h2>
                <p className="gn-game__text gn-game__text--intro">
                  Two teams, one wooden ball (the rur) and curved sticks. Carry the ball to the gold
                  goal on the right and strike it through. The rivals try to score in your red goal
                  on the left.
                </p>
                <ul className="gn-game__how">
                  <li>
                    <strong>Move:</strong> WASD, arrow keys, the joystick, or hold on the field.
                  </li>
                  <li>
                    <strong>Strike:</strong> Space bar or the Strike button.
                  </li>
                  <li>
                    <strong>Win:</strong> first team to {cfg.target} goals, or the higher score when
                    the {cfg.time}-second timer ends.
                  </li>
                </ul>
                <button type="button" className="gn-game__start" onClick={startMatch}>
                  <Play size={17} aria-hidden="true" />
                  Start Match
                </button>
              </div>
            </div>
          ) : null}

          {paused ? (
            <div className="gn-game__overlay">
              <div className="gn-game__card">
                <span className="gn-kicker">Take a breath</span>
                <h2 className="gn-game__heading">Paused</h2>
                <p className="gn-game__text">
                  The village waits. Your score is {score.you} to {score.rival}.
                </p>
                <div className="gn-game__actions">
                  <button type="button" className="gn-game__start" onClick={togglePause}>
                    <Play size={17} aria-hidden="true" />
                    Resume
                  </button>
                  <button type="button" className="gn-btn-ghost" onClick={startMatch}>
                    <RotateCcw size={15} aria-hidden="true" />
                    Restart
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {over ? (
            <div className="gn-game__overlay">
              <div className="gn-game__card">
                {result === 'won' ? (
                  <>
                    <span className="gn-result__icon" aria-hidden="true">
                      <Trophy size={28} />
                    </span>
                    <span className="gn-am gn-result__am" lang="am">መልካም ገና!</span>
                    <h2 className="gn-game__heading">You won the Genna match!</h2>
                    <p className="gn-game__text">
                      Final score: you {score.you}, rivals {score.rival}. The whole village
                      celebrates with you around the chibo fire.
                    </p>
                  </>
                ) : result === 'lost' ? (
                  <>
                    <span className="gn-kicker">Good match</span>
                    <h2 className="gn-game__heading">The rival team took this round.</h2>
                    <p className="gn-game__text">
                      Final score: you {score.you}, rivals {score.rival}. The rur is ready whenever
                      you want another go.
                    </p>
                  </>
                ) : (
                  <>
                    <span className="gn-kicker">Even teams</span>
                    <h2 className="gn-game__heading">A draw!</h2>
                    <p className="gn-game__text">
                      Both teams scored {score.you}. Play one more round to settle it.
                    </p>
                  </>
                )}
                <div className="gn-game__actions">
                  <button type="button" className="gn-game__start" onClick={startMatch}>
                    <RotateCcw size={16} aria-hidden="true" />
                    Play again
                  </button>
                  <button type="button" className="gn-btn-ghost" onClick={() => onCloseRef.current?.()}>
                    Back to the village
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {over && result === 'won' ? <Confetti active count={46} colors={YOU_COLORS} /> : null}
        </div>

        <div className="gn-game__controls">
          <div className="gn-joy-wrap">
            <div
              className="gn-joystick"
              ref={joystickRef}
              onPointerDown={onJoyDown}
              onPointerMove={onJoyMove}
              onPointerUp={onJoyEnd}
              onPointerCancel={onJoyEnd}
              aria-label="Joystick: drag to move"
              role="group"
            >
              <span className="gn-joystick__knob" ref={knobRef} />
            </div>
            <span className="gn-joy-wrap__label">Move</span>
          </div>

          <p className="gn-game__keys" aria-hidden="true">
            <kbd>W</kbd>
            <kbd>A</kbd>
            <kbd>S</kbd>
            <kbd>D</kbd> or arrows to move · <kbd>Space</kbd> to strike · <kbd>P</kbd> to pause
          </p>

          <button
            type="button"
            className="gn-strike"
            onPointerDown={(event) => {
              event.preventDefault();
              strike();
            }}
            onClick={(event) => {
              // Keyboard activation (Enter) fires click without pointerdown.
              if (event.detail === 0) strike();
            }}
            aria-label="Strike the ball"
          >
            <span>Strike</span>
            <small>Space</small>
          </button>
        </div>
      </div>
    </div>
  );
}
