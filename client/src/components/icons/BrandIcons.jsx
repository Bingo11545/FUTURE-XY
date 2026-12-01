import { useId } from 'react';

/**
 * Brand marks for the digital products.
 *
 * Each glyph is drawn in a 48x48 viewBox and inherits its box from CSS, so one
 * component works in a card (compact) and on a product page (large). Gradient
 * ids come from useId() so repeated instances never collide.
 */

const SVG_PROPS = {
  viewBox: '0 0 48 48',
  role: 'presentation',
  focusable: 'false',
  'aria-hidden': 'true',
};

function TelegramBase({ gradientId }) {
  return (
    <>
      <circle cx="24" cy="24" r="20" fill={`url(#${gradientId})`} />
      <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />
      <g transform="translate(7.8 7.8) scale(1.35)">
        <path
          d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z"
          fill="#ffffff"
        />
      </g>
    </>
  );
}

export function TelegramMark({ className = '' }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={className} {...SVG_PROPS}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#37BBFE" />
          <stop offset="100%" stopColor="#007DBB" />
        </linearGradient>
      </defs>
      <TelegramBase gradientId={id} />
    </svg>
  );
}

/** Telegram logo with a premium star badge in the corner. */
export function TelegramPremiumMark({ className = '' }) {
  const id = useId().replace(/:/g, '');
  const badgeId = `${id}-badge`;
  return (
    <svg className={className} {...SVG_PROPS}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#37BBFE" />
          <stop offset="100%" stopColor="#007DBB" />
        </linearGradient>
        <linearGradient id={badgeId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#22D3EE" />
        </linearGradient>
      </defs>
      <TelegramBase gradientId={id} />
      <g transform="translate(36 36)">
        <circle r="9" fill="#080D18" />
        <circle r="8" fill={`url(#${badgeId})`} stroke="rgba(255,255,255,0.35)" strokeWidth="0.7" />
        <path
          d="M0 -4.6 L1.3 -1.3 L4.6 0 L1.3 1.3 L0 4.6 L-1.3 1.3 L-4.6 0 L-1.3 -1.3 Z"
          fill="#ffffff"
        />
      </g>
    </svg>
  );
}

/** Telegram Stars: the star symbol used for the Stars currency. */
export function TelegramStarsMark({ className = '' }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={className} {...SVG_PROPS}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#FFE08A" />
          <stop offset="55%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="22" fill={`url(#${id}-glow)`} />
      <path
        d="M24 3.5 L28.6 17.2 L43 21 L29.6 27.4 L33.4 41.5 L24 32.6 L14.6 41.5 L18.4 27.4 L5 21 L19.4 17.2 Z"
        fill={`url(#${id})`}
        stroke="rgba(255,255,255,0.4)"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
      <path d="M24 10.5 L26.4 20.2 L24 24.5 L21.6 20.2 Z" fill="#FFF6D8" opacity="0.75" />
      <path d="M39 9 L40.2 12.4 L43.6 13.6 L40.2 14.8 L39 18.2 L37.8 14.8 L34.4 13.6 L37.8 12.4 Z" fill="#FFE8A3" opacity="0.9" />
    </svg>
  );
}

export function TikTokMark({ className = '' }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={className} {...SVG_PROPS}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#25F4EE" />
          <stop offset="100%" stopColor="#FE2C55" />
        </linearGradient>
      </defs>
      <g transform="translate(7 5) scale(1.42)">
        <path
          d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.9.06-3.8.07-5.7.01-4.13-.01-8.26.02-12.39z"
          fill={`url(#${id})`}
        />
      </g>
    </svg>
  );
}

/** TikTok note combined with a coin for the coins product. */
export function TikTokCoinsMark({ className = '' }) {
  const id = useId().replace(/:/g, '');
  const coinId = `${id}-coin`;
  return (
    <svg className={className} {...SVG_PROPS}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#25F4EE" />
          <stop offset="100%" stopColor="#FE2C55" />
        </linearGradient>
        <linearGradient id={coinId} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#FFE08A" />
          <stop offset="100%" stopColor="#E08A00" />
        </linearGradient>
      </defs>
      <g transform="translate(1 4) scale(1.2)">
        <path
          d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.9.06-3.8.07-5.7.01-4.13-.01-8.26.02-12.39z"
          fill={`url(#${id})`}
        />
      </g>
      <g transform="translate(35 35)">
        <circle r="10" fill="#080D18" />
        <circle r="9" fill={`url(#${coinId})`} stroke="rgba(255,255,255,0.45)" strokeWidth="0.8" />
        <path d="M0 -5 L1.4 -1.4 L5 0 L1.4 1.4 L0 5 L-1.4 1.4 L-5 0 L-1.4 -1.4 Z" fill="#3B2A06" opacity="0.75" />
      </g>
    </svg>
  );
}

/** Connectivity: rounded signal arcs with a cyan-to-blue sweep. */
export function WifiMark({ className = '' }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={className} {...SVG_PROPS}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5EEAD4" />
          <stop offset="55%" stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
      </defs>
      {[20, 13.2, 6.6].map((radius) => {
        const offset = (radius * Math.SQRT1_2).toFixed(2);
        return (
          <path
            key={radius}
            d={`M ${(24 - offset).toFixed(2)} ${(37 - offset).toFixed(2)} A ${radius} ${radius} 0 0 1 ${(24 + Number(offset)).toFixed(2)} ${(37 - offset).toFixed(2)}`}
            fill="none"
            stroke={`url(#${id})`}
            strokeWidth="3.6"
            strokeLinecap="round"
            opacity={radius === 20 ? 0.55 : radius === 13.2 ? 0.8 : 1}
          />
        );
      })}
      <circle cx="24" cy="37" r="2.8" fill="#67E8F9" />
    </svg>
  );
}
