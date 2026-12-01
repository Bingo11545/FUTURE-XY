import { Package } from 'lucide-react';
import {
  TelegramMark,
  TelegramPremiumMark,
  TelegramStarsMark,
  TikTokCoinsMark,
  TikTokMark,
  WifiMark,
} from '../icons/BrandIcons.jsx';

/**
 * Product glyphs, chosen by product slug first and by the stored `icon` key
 * second. Products added later fall back to a neutral package mark, so the
 * catalog keeps working without touching this file.
 */
const MARKS = {
  telegram: TelegramMark,
  'telegram-premium': TelegramPremiumMark,
  'telegram-stars': TelegramStarsMark,
  tiktok: TikTokMark,
  'tiktok-coins': TikTokCoinsMark,
  internet: WifiMark,
};

const BY_SLUG = {
  'telegram-premium': 'telegram-premium',
  'telegram-stars': 'telegram-stars',
  'tiktok-coins': 'tiktok-coins',
  'unlimited-internet-airtime': 'internet',
  'unlimited-internet': 'internet',
};

const BY_ICON = {
  send: 'telegram',
  star: 'telegram-stars',
  music: 'tiktok',
  wifi: 'internet',
  globe: 'internet',
};

const BRANDS = {
  telegram: 'telegram',
  'telegram-premium': 'telegram-premium',
  'telegram-stars': 'telegram-stars',
  tiktok: 'tiktok',
  'tiktok-coins': 'tiktok-coins',
  internet: 'internet',
};

export function ProductGlyph({ product, size = 'md', className = '', decorative = true }) {
  const key = BY_SLUG[product?.slug] ?? BY_ICON[product?.icon] ?? null;
  const Mark = key ? MARKS[key] : null;

  return (
    <span
      className={`product-glyph product-glyph--${size}${className ? ` ${className}` : ''}`}
      data-brand={key ? BRANDS[key] : 'default'}
      aria-hidden={decorative ? 'true' : undefined}
    >
      <span className="product-glyph__halo" />
      <span className="product-glyph__mark">
        {Mark ? <Mark /> : <Package strokeWidth={1.4} />}
      </span>
    </span>
  );
}
