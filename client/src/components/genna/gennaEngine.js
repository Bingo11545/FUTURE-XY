/**
 * Genna Chewata rules, kept free of React and canvas so they can run in Node.
 *
 * Two teams strike a wooden ball (the rur) with curved sticks. The visitor
 * controls one player, a team mate helps, and two rivals defend. First team to
 * the target score wins; if time runs out, the higher score wins.
 */

export const W = 960;
export const H = 560;
export const FIELD = { left: 36, top: 88, right: 924, bottom: 532 };
export const CENTER = { x: W / 2, y: H / 2 };
export const GOAL_HALF = 84;
export const GOAL_TOP = CENTER.y - GOAL_HALF;
const GOAL_BOTTOM = CENTER.y + GOAL_HALF;
export const BALL_R = 13;
const PLAYER_R = 21;
const PLAYER_SPEED = 268;
export const SWING_TIME = 0.26;
const MAX_BALL_SPEED = 940;

export const YOU_COLORS = ['#f2c14e', '#2f9e44', '#cf3a2e', '#fff1c9', '#e9b949'];
const DUST_COLORS = ['#e8d8b8', '#cfc3a6', '#fff2d6'];
const RIVAL_COLORS = ['#cf3a2e', '#f2c14e', '#9a8f7a', '#fff1c9'];

export const GENNA_DIFFICULTIES = {
  easy: { label: 'Easy', aiSpeed: 150, mateSpeed: 165, matePower: 560, mateAim: 300, mateCooldown: 2.1, target: 2, time: 90, swingTime: 0.98, aimError: 0.46 },
  normal: { label: 'Normal', aiSpeed: 195, mateSpeed: 178, matePower: 580, mateAim: 270, mateCooldown: 1.8, target: 3, time: 80, swingTime: 0.8, aimError: 0.3 },
  hard: { label: 'Hard', aiSpeed: 236, mateSpeed: 205, matePower: 620, mateAim: 210, mateCooldown: 1.4, target: 4, time: 70, swingTime: 0.62, aimError: 0.18 },
};

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const formatTime = (seconds) => {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/* ------------------------------------------------------------------ */
/* State and rules                                                     */
/* ------------------------------------------------------------------ */

export function createInput() {
  return { keys: new Set(), joyX: 0, joyY: 0, pointing: false, px: 0, py: 0, swing: false };
}

function resetPositions(g, kickoffTo) {
  g.you.x = kickoffTo === 'you' ? 260 : 225;
  g.you.y = CENTER.y + 26;
  g.mate.x = 185;
  g.mate.y = CENTER.y - 106;
  g.rivals[0].x = 705;
  g.rivals[0].y = CENTER.y + 14;
  g.rivals[1].x = 770;
  g.rivals[1].y = CENTER.y - 112;
  g.ball.x = CENTER.x;
  g.ball.y = CENTER.y;
  g.ball.vx = 0;
  g.ball.vy = 0;
  [g.you, g.mate, ...g.rivals].forEach((entity) => {
    entity.swing = 0;
    entity.cooldown = 0;
    entity.faceX = entity.x < CENTER.x ? 1 : -1;
    entity.faceY = 0;
  });
}

export function createGame(cfg) {
  const g = {
    score: { you: 0, rival: 0 },
    timeLeft: cfg.time,
    elapsed: 0,
    resetTimer: 0,
    particles: [],
    banner: { text: '', timer: 0 },
    ball: { x: CENTER.x, y: CENTER.y, vx: 0, vy: 0, spin: 0 },
    you: { x: 0, y: 0, r: PLAYER_R, faceX: 1, faceY: 0, swing: 0, cooldown: 0 },
    mate: { x: 0, y: 0, r: PLAYER_R, faceX: 1, faceY: 0, swing: 0, cooldown: 0 },
    rivals: [
      { x: 0, y: 0, r: PLAYER_R, faceX: -1, faceY: 0, swing: 0, cooldown: 0 },
      { x: 0, y: 0, r: PLAYER_R, faceX: -1, faceY: 0, swing: 0, cooldown: 0 },
    ],
  };
  resetPositions(g, 'you');
  return g;
}

function clampEntity(entity) {
  entity.x = clamp(entity.x, FIELD.left + entity.r, FIELD.right - entity.r);
  entity.y = clamp(entity.y, FIELD.top + entity.r, FIELD.bottom - entity.r);
}

function steer(entity, tx, ty, speed, dt) {
  const dx = tx - entity.x;
  const dy = ty - entity.y;
  const d = Math.hypot(dx, dy);
  if (d < 3) return;
  const nx = dx / d;
  const ny = dy / d;
  entity.x += nx * speed * dt;
  entity.y += ny * speed * dt;
  entity.faceX = nx;
  entity.faceY = ny;
  clampEntity(entity);
}

function spawnParticles(g, x, y, count, colors, { dust = false } = {}) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = dust ? 30 + Math.random() * 70 : 130 + Math.random() * 300;
    const life = dust ? 0.35 + Math.random() * 0.25 : 1.1 + Math.random() * 0.9;
    g.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (dust ? 20 : 190),
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 12,
      size: dust ? 4 + Math.random() * 3 : 6 + Math.random() * 7,
      color: colors[Math.floor(Math.random() * colors.length)],
      life,
      max: life,
      dust,
    });
  }
  if (g.particles.length > 360) g.particles.splice(0, g.particles.length - 360);
}

function stepParticles(g, dt) {
  for (let i = g.particles.length - 1; i >= 0; i -= 1) {
    const p = g.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      g.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.dust ? -12 : 520) * dt;
    if (!p.dust) p.vx *= Math.exp(-0.8 * dt);
    p.rot += p.vr * dt;
  }
}

/** Keep a moving player from standing inside the ball. */
function separate(entity, ball) {
  const dx = ball.x - entity.x;
  const dy = ball.y - entity.y;
  const d = Math.hypot(dx, dy) || 1;
  const min = entity.r + BALL_R - 3;
  if (d >= min) return;
  const nx = dx / d;
  const ny = dy / d;
  ball.x = clamp(entity.x + nx * min, FIELD.left + BALL_R, FIELD.right - BALL_R);
  ball.y = clamp(entity.y + ny * min, FIELD.top + BALL_R, FIELD.bottom - BALL_R);
  ball.vx += nx * 40;
  ball.vy += ny * 40;
}

/** Strike the ball if it is within reach of the stick. */
function tryStrike(g, entity, aimX, aimY, power) {
  const ball = g.ball;
  const dx = ball.x - entity.x;
  const dy = ball.y - entity.y;
  const d = Math.hypot(dx, dy);
  if (d > entity.r + BALL_R + 46) return false;

  const nx = d > 0.001 ? dx / d : entity.faceX;
  const ny = d > 0.001 ? dy / d : entity.faceY;
  let ax = aimX - ball.x;
  let ay = aimY - ball.y;
  const aimLength = Math.hypot(ax, ay) || 1;
  ax /= aimLength;
  ay /= aimLength;

  let vx = nx * 0.48 + ax * 0.52;
  let vy = ny * 0.48 + ay * 0.52;
  const vLength = Math.hypot(vx, vy) || 1;
  vx /= vLength;
  vy /= vLength;

  ball.vx = vx * power;
  ball.vy = vy * power;
  const gap = entity.r + BALL_R + 2;
  ball.x = clamp(entity.x + nx * gap, FIELD.left + BALL_R, FIELD.right - BALL_R);
  ball.y = clamp(entity.y + ny * gap, FIELD.top + BALL_R, FIELD.bottom - BALL_R);
  spawnParticles(g, ball.x, ball.y, 7, DUST_COLORS, { dust: true });
  return true;
}

/**
 * Score a goal for one side, start the celebration particles, and reset the
 * players for the next kick-off. Returns 'won' or 'lost' when the target score
 * is reached, otherwise null.
 */
export function resolveGoal(g, cfg, side) {
  if (side === 'you') {
    g.score.you += 1;
    spawnParticles(g, FIELD.right - 22, CENTER.y, 48, YOU_COLORS);
    g.banner = { text: 'ጎል! GOAL!', timer: 1.7 };
  } else {
    g.score.rival += 1;
    spawnParticles(g, FIELD.left + 22, CENTER.y, 18, RIVAL_COLORS);
    g.banner = { text: 'Rival goal', timer: 1.7 };
  }
  if (g.score.you >= cfg.target) return 'won';
  if (g.score.rival >= cfg.target) return 'lost';
  g.resetTimer = 1.15;
  resetPositions(g, side === 'you' ? 'rival' : 'you');
  return null;
}

/** Result of a match when time runs out or the player finishes early. */
export function matchOutcome(g) {
  if (g.score.you > g.score.rival) return 'won';
  if (g.score.you < g.score.rival) return 'lost';
  return 'draw';
}

export function stepGame(g, cfg, input, dt) {
  const events = [];
  stepParticles(g, dt);
  if (g.banner.timer > 0) g.banner.timer = Math.max(0, g.banner.timer - dt);
  g.elapsed += dt;

  if (g.resetTimer > 0) {
    g.resetTimer = Math.max(0, g.resetTimer - dt);
    return events;
  }

  g.timeLeft = Math.max(0, g.timeLeft - dt);

  const ball = g.ball;
  const you = g.you;
  const everyone = [you, g.mate, ...g.rivals];
  everyone.forEach((entity) => {
    entity.swing = Math.max(0, entity.swing - dt);
    entity.cooldown = Math.max(0, entity.cooldown - dt);
  });

  /* ---- the visitor's player ---- */
  const keys = input.keys;
  let ix = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0) + input.joyX;
  let iy = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0) + input.joyY;
  let magnitude = Math.hypot(ix, iy);
  if (magnitude > 1) {
    ix /= magnitude;
    iy /= magnitude;
    magnitude = 1;
  }
  if (magnitude < 0.12 && input.pointing) {
    const dx = input.px - you.x;
    const dy = input.py - you.y;
    const d = Math.hypot(dx, dy);
    if (d > 14) {
      const k = Math.min(1, d / 70);
      ix = (dx / d) * k;
      iy = (dy / d) * k;
      magnitude = k;
    }
  }

  if (magnitude > 0.05) {
    you.x += ix * PLAYER_SPEED * dt;
    you.y += iy * PLAYER_SPEED * dt;
    you.faceX = ix / Math.max(0.001, magnitude);
    you.faceY = iy / Math.max(0.001, magnitude);
  } else {
    const dx = ball.x - you.x;
    const dy = ball.y - you.y;
    const d = Math.hypot(dx, dy) || 1;
    you.faceX = dx / d;
    you.faceY = dy / d;
  }
  clampEntity(you);

  if (input.swing) {
    input.swing = false;
    if (you.cooldown <= 0) {
      you.cooldown = 0.36;
      you.swing = SWING_TIME;
      const aimY = clamp(CENTER.y + (you.y - ball.y) * 0.85, GOAL_TOP + 16, GOAL_BOTTOM - 16);
      tryStrike(g, you, FIELD.right + 26, aimY, 770);
    }
  }

  /* ---- team mate: chases the ball and passes or shoots ---- */
  const mate = g.mate;
  {
    let tx = ball.x - 52;
    let ty = ball.y + (ball.y > CENTER.y ? -18 : 18);
    if (ball.x > W * 0.66) {
      tx = Math.min(ball.x - 70, W * 0.68);
      ty = clamp(ball.y - 30, FIELD.top + 50, FIELD.bottom - 50);
    }
    steer(mate, tx, ty, cfg.mateSpeed, dt);
    if (mate.cooldown <= 0 && distance(mate, ball) < 76) {
      mate.cooldown = cfg.mateCooldown;
      mate.swing = SWING_TIME;
      const aimY = clamp(CENTER.y + (Math.random() - 0.5) * cfg.mateAim, GOAL_TOP - 70, GOAL_BOTTOM + 70);
      tryStrike(g, mate, FIELD.right + 26, aimY, cfg.matePower);
    }
  }

  /* ---- rivals: one chases, one defends ---- */
  const chaser = distance(g.rivals[0], ball) <= distance(g.rivals[1], ball) ? g.rivals[0] : g.rivals[1];
  g.rivals.forEach((rival) => {
    if (rival === chaser) {
      const tx = ball.x + 52;
      const ty = ball.y + (ball.y > CENTER.y ? -16 : 16);
      steer(rival, tx, ty, cfg.aiSpeed, dt);
      if (rival.cooldown <= 0 && distance(rival, ball) < 76) {
        rival.cooldown = cfg.swingTime;
        rival.swing = SWING_TIME;
        const aimY = clamp(
          CENTER.y + (Math.random() - 0.5) * 2 * cfg.aimError * GOAL_HALF * 1.5,
          GOAL_TOP + 10,
          GOAL_BOTTOM - 10,
        );
        tryStrike(g, rival, FIELD.left - 26, aimY, 710);
      }
    } else {
      const tx = clamp(ball.x * 0.4, FIELD.left + 90, W * 0.36);
      const ty = clamp(ball.y + (ball.x > CENTER.x ? -26 : 26), GOAL_TOP - 40, GOAL_BOTTOM + 40);
      steer(rival, tx, ty, cfg.aiSpeed * 0.94, dt);
    }
  });

  /* ---- ball ---- */
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const friction = Math.exp(-0.9 * dt);
  ball.vx *= friction;
  ball.vy *= friction;
  ball.spin += ball.vx * dt * 0.015;

  everyone.forEach((entity) => separate(entity, ball));

  if (ball.x - BALL_R < FIELD.left) {
    if (ball.y > GOAL_TOP && ball.y < GOAL_BOTTOM) {
      events.push({ type: 'goal', side: 'rival' });
      return events;
    }
    ball.x = FIELD.left + BALL_R;
    ball.vx = Math.abs(ball.vx) * 0.82;
  }
  if (ball.x + BALL_R > FIELD.right) {
    if (ball.y > GOAL_TOP && ball.y < GOAL_BOTTOM) {
      events.push({ type: 'goal', side: 'you' });
      return events;
    }
    ball.x = FIELD.right - BALL_R;
    ball.vx = -Math.abs(ball.vx) * 0.82;
  }
  if (ball.y - BALL_R < FIELD.top) {
    ball.y = FIELD.top + BALL_R;
    ball.vy = Math.abs(ball.vy) * 0.82;
  }
  if (ball.y + BALL_R > FIELD.bottom) {
    ball.y = FIELD.bottom - BALL_R;
    ball.vy = -Math.abs(ball.vy) * 0.82;
  }

  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > MAX_BALL_SPEED) {
    ball.vx = (ball.vx / speed) * MAX_BALL_SPEED;
    ball.vy = (ball.vy / speed) * MAX_BALL_SPEED;
  }

  return events;
}
