/**
 * Personalization helpers for the gift demos.
 *
 * A preview link can carry the real gift details:
 *   ?to=Sarah&from=Alex&message=Line%20one%0ALine%20two
 *   &photos=/gifts/photo-1.webp,https://example.com/photo.jpg
 *   &music=off
 *
 * Photos accept same-site paths or https links (up to six). Text is trimmed
 * to a safe length and angle brackets are removed.
 */
export function cleanGiftText(value, fallback, max = 40) {
  const text = String(value ?? '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, max);
  return text || fallback;
}

const MAX_MESSAGE = 900;
const MAX_PHOTOS = 6;
const PHOTO_PATTERN = /^(?:\/[A-Za-z0-9/_\-.]+|https:\/\/[^\s"'<>]+)$/;
const SALUTATION = /^(dear\b|my dearest\b|happy birthday\b|merry christmas\b)/i;
const HEX_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * Safe visual presets. `theme` is a short key; the readable names used in the
 * order form ("Gold and elegant", "Soft blush and ivory") map to the same keys.
 */
export const GIFT_THEME_PRESETS = ['classic', 'gold', 'midnight', 'pastel', 'evergreen'];


const THEME_ALIASES = [
  [/gold|elegant/i, 'gold'],
  [/midnight|night|neon|black|dark/i, 'midnight'],
  [/pastel|playful|mint|soft/i, 'pastel'],
  [/festive|warm|christmas|evergreen|forest/i, 'evergreen'],
  [/classic|blush|ivory|minimal|white|rose/i, 'classic'],
];

/** Reads a short theme key or a readable theme name. Returns null when unsupported. */
export function readGiftTheme(value) {
  const text = String(value ?? '').trim().slice(0, 60);
  if (!text) return null;
  const key = text.toLowerCase();
  if (GIFT_THEME_PRESETS.includes(key)) return key;
  const match = THEME_ALIASES.find(([pattern]) => pattern.test(text));
  return match ? match[1] : null;
}

/** Reads a safe #rgb or #rrggbb accent colour, or null. */
export function readGiftAccent(value) {
  const text = String(value ?? '').trim().slice(0, 7);
  if (!HEX_PATTERN.test(text)) return null;
  return text.length === 4
    ? `#${text[1]}${text[1]}${text[2]}${text[2]}${text[3]}${text[3]}`.toLowerCase()
    : text.toLowerCase();
}

/** Splits a message into short paragraphs for the reveal animation. */
export function splitMessage(message) {
  const lines = String(message ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[<>]/g, '')
    .trim()
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  // The card already writes the greeting with the recipient name.
  if (lines.length > 1 && lines[0].length <= 60 && SALUTATION.test(lines[0])) {
    lines.shift();
  }

  return lines.slice(0, 8);
}

function readPhotos(value) {
  if (!value) return null;
  const found = String(value)
    .split(',')
    .map((item) => item.trim())
    .filter((item) => PHOTO_PATTERN.test(item))
    .slice(0, MAX_PHOTOS);

  if (!found.length) return null;
  return found.map((src, index) => ({
    src,
    alt: `Personal photo ${index + 1}`,
    caption: 'A memory chosen for this gift.',
  }));
}

export function readGiftDemoParams(params, defaults) {
  const rawMessage = String(params.get('message') ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, MAX_MESSAGE);

  return {
    name: cleanGiftText(params.get('to'), defaults.name),
    from: cleanGiftText(params.get('from'), defaults.from, 48),
    paragraphs: splitMessage(rawMessage || defaults.message),
    photos: readPhotos(params.get('photos')),
    musicOff: params.get('music') === 'off',
    theme: readGiftTheme(params.get('theme') ?? params.get('colors')),
    accent: readGiftAccent(params.get('accent') ?? params.get('color')),
    question: cleanGiftText(params.get('question'), '', 140) || null,
    yesMessage: cleanGiftText(params.get('yesMessage') ?? params.get('yes'), '', MAX_MESSAGE) || null,
  };
}
