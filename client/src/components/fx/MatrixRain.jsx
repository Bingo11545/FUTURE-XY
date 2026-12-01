import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';

/* Binary rain palette: a near-white neon head, bright and mid green for the
   body of the trail, and a darker green that fades out at the tail. */
const HEAD_COLOR = '#e4ffe9';
const BRIGHT_COLOR = '#8bfcb0';
const MID_COLOR = '#37e07a';
const TAIL_COLOR = '#15803d';
const HEAD_GLOW = 'rgba(74, 222, 128, 0.95)';
const TRAIL_GLOW = 'rgba(74, 222, 128, 0.5)';

/* Distant columns are rendered at a fraction of the device resolution and
   composited through a single small blur, which is cheaper than filtering
   every glyph and produces the depth-of-field falloff. */
const FAR_RATIO = 0.62;
const FAR_BLUR = 'blur(1px)';
const FAR_ALPHA = 0.62;

const pickGlyph = () => (Math.random() < 0.5 ? '0' : '1');

const trailColor = (index) => {
  if (index === 0) return HEAD_COLOR;
  if (index < 3) return BRIGHT_COLOR;
  if (index < 7) return MID_COLOR;
  return TAIL_COLOR;
};

/* Opacity by distance from the head, so trails dissolve instead of blurring. */
const trailAlpha = (index) => {
  if (index === 0) return 1;
  if (index < 3) return 0.96;
  if (index < 7) return 0.82;
  if (index < 12) return 0.58;
  return Math.max(0.16, 0.46 - index * 0.016);
};

/**
 * Matrix-style binary rain, fixed behind the whole site.
 *
 * One canvas for the entire page. Every column keeps its own trail of 0/1
 * glyphs, speed and density, and is assigned to a depth layer at creation:
 * "near" columns are drawn sharp on the main canvas, "far" columns are drawn
 * on a smaller offscreen canvas that is composited once per frame with a
 * subtle blur. Glyphs are snapped to a cell grid so digits stay legible rather
 * than smearing. Nothing here re-renders React.
 */
export function MatrixRain() {
  const canvasRef = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return undefined;

    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return undefined;

    let frame = 0;
    let resizeTimer = 0;
    let running = false;
    let lastPaint = 0;
    let width = 0;
    let height = 0;
    let fontSize = 18;
    let lineHeight = 24;
    let columnGap = 24;
    let columns = [];
    let farCanvas = null;
    let farContext = null;

    const makeColumn = (index) => {
      const trail = 10 + Math.floor(Math.random() * 12);
      return {
        x: index * columnGap,
        head: Math.floor(Math.random() * (height / lineHeight + 26)) - 14,
        speed: 5 + Math.random() * 15, // cells per second
        trail,
        active: Math.random() > 0.14,
        // Stable depth map: the same columns stay distant across resets.
        layer: Math.random() < 0.4 ? 'far' : 'near',
        // A minority of columns carry a second soft glow in the trail.
        glowIndex: Math.random() < 0.34 ? 1 + Math.floor(Math.random() * 8) : -1,
        chars: Array.from({ length: trail }, pickGlyph),
        lastCell: null,
      };
    };

    /** One new glyph enters at the head each time the column crosses a cell. */
    const refreshGlyphs = (column) => {
      const headCell = Math.floor(column.head);
      if (column.lastCell === headCell) return;
      column.chars.pop();
      column.chars.unshift(pickGlyph());
      column.lastCell = headCell;
    };

    const drawColumn = (ctx, column, alphaScale, glowStrength) => {
      const headCell = Math.floor(column.head);

      for (let index = 0; index < column.chars.length; index += 1) {
        const y = (headCell - index) * lineHeight;
        if (y < -lineHeight) break;
        if (y > height) continue;

        ctx.globalAlpha = trailAlpha(index) * alphaScale;
        ctx.fillStyle = trailColor(index);

        const isHead = index === 0;
        const glows = glowStrength > 0 && (isHead || index === column.glowIndex);

        if (glows) {
          ctx.shadowColor = isHead ? HEAD_GLOW : TRAIL_GLOW;
          ctx.shadowBlur = isHead ? 12 * glowStrength : 7 * glowStrength;
        }

        ctx.fillText(column.chars[index], column.x, y);

        if (glows) {
          ctx.shadowBlur = 0;
          ctx.shadowColor = 'transparent';
        }
      }

      ctx.globalAlpha = 1;
    };

    const paint = () => {
      context.clearRect(0, 0, width, height);

      if (farContext) {
        farContext.clearRect(0, 0, width, height);

        for (const column of columns) {
          if (column.active && column.layer === 'far') {
            drawColumn(farContext, column, FAR_ALPHA, 0.6);
          }
        }

        // A single filtered composite per frame keeps the depth pass cheap.
        context.filter = FAR_BLUR;
        context.drawImage(farCanvas, 0, 0, width, height);
        context.filter = 'none';
      }

      for (const column of columns) {
        if (column.active && column.layer === 'near') {
          drawColumn(context, column, 1, 1);
        }
      }
    };

    const setup = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const compact = window.matchMedia('(max-width: 640px)').matches;

      fontSize = compact ? 16 : 18;
      lineHeight = Math.round(fontSize * 1.34);
      columnGap = Math.round(fontSize * 1.32);

      // Match the rendered box (excludes the scrollbar), not the window.
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.font = `700 ${fontSize}px "JetBrains Mono", ui-monospace, SFMono-Regular, Consolas, monospace`;
      context.textAlign = 'left';
      context.textBaseline = 'top';

      farCanvas = farCanvas ?? document.createElement('canvas');
      farCanvas.width = Math.max(1, Math.floor(width * dpr * FAR_RATIO));
      farCanvas.height = Math.max(1, Math.floor(height * dpr * FAR_RATIO));
      farContext = farCanvas.getContext('2d');
      farContext.setTransform(dpr * FAR_RATIO, 0, 0, dpr * FAR_RATIO, 0, 0);
      farContext.font = context.font;
      farContext.textAlign = 'left';
      farContext.textBaseline = 'top';

      const count = Math.ceil(width / columnGap) + 1;
      columns = Array.from({ length: count }, (_, index) => makeColumn(index));
      columns.forEach(refreshGlyphs);

      // Paint one frame immediately so the rain is present before the first
      // animation frame (and stays visible if animation frames are throttled).
      paint();
    };

    const draw = (time) => {
      frame = requestAnimationFrame(draw);
      if (lastPaint && time - lastPaint < 1000 / 60) return;

      const delta = lastPaint ? Math.min(64, time - lastPaint) / 1000 : 1 / 60;
      lastPaint = time;

      for (const column of columns) {
        column.head += column.speed * delta;
        refreshGlyphs(column);

        if (column.head * lineHeight > height + column.trail * lineHeight) {
          column.trail = 10 + Math.floor(Math.random() * 12);
          column.head = -Math.random() * 16 - 2;
          column.speed = 5 + Math.random() * 15;
          column.chars = Array.from({ length: column.trail }, pickGlyph);
          column.lastCell = null;
          column.active = Math.random() > 0.14;
        }
      }

      paint();
    };

    const start = () => {
      if (running) return;
      running = true;
      lastPaint = 0;
      frame = requestAnimationFrame(draw);
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };

    const onVisibilityChange = () => {
      if (document.hidden) stop();
      else start();
    };

    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(setup, 160);
    };

    setup();
    if (!document.hidden) start();

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('resize', onResize);

    return () => {
      stop();
      window.clearTimeout(resizeTimer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', onResize);
    };
  }, [reduced]);

  if (reduced) return null;

  return (
    <>
      <canvas ref={canvasRef} className="matrix-rain" aria-hidden="true" />
      <span className="matrix-veil" aria-hidden="true" />
    </>
  );
}
