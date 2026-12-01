/** Telegram is the single support and ordering channel for FUTURE XY. */
export const TELEGRAM_USERNAME = '@h1webdevlopment';
export const TELEGRAM_HANDLE = 'h1webdevlopment';
export const TELEGRAM_URL = 'https://t.me/h1webdevlopment';

/**
 * Deep link that pre-fills the message when the client supports it.
 * Opening Telegram never confirms an order — the admin still has to accept it.
 */
export function telegramLink(message = '') {
  const text = String(message).trim();
  return text ? `${TELEGRAM_URL}?text=${encodeURIComponent(text)}` : TELEGRAM_URL;
}

export const PRODUCT_CATEGORIES = [
  'Telegram',
  'TikTok',
  'Internet & Airtime',
  'Boosts',
  'Other',
];

export const PRODUCT_AVAILABILITY = [
  { value: 'available', label: 'Available', tone: 'success' },
  { value: 'limited', label: 'Limited availability', tone: 'warning' },
  { value: 'on-request', label: 'On request', tone: 'accent' },
  { value: 'unavailable', label: 'Currently unavailable', tone: 'neutral' },
];

export const PRODUCT_AVAILABILITY_VALUES = PRODUCT_AVAILABILITY.map((item) => item.value);

export const PRODUCT_AVAILABILITY_MAP = PRODUCT_AVAILABILITY.reduce(
  (acc, item) => ({ ...acc, [item.value]: item }),
  {},
);

/** Digital products are priced in Birr; the currency is stored with the record. */
export const DEFAULT_CURRENCY = 'ETB';
