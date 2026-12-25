/**
 * Personalized Digital Gifts catalog.
 *
 * Prices live here, not in the request body, so the backend can accept a
 * package label from the browser without trusting a price. Both the public
 * order form and the API import this file.
 */
export const GIFT_CATEGORY = 'Personalized Digital Gifts';

export const GIFT_SERVICES = [
  {
    slug: 'digital-birthday-gifts',
    demoSlug: 'birthday',
    title: 'Digital Birthday Gifts',
    packages: [
      {
        label: 'Classic Birthday',
        price: 1500,
        duration: 'Ready in 3 days',
        description: 'One animated birthday page, a written wish and three photos.',
      },
      {
        label: 'Premium Birthday',
        price: 2500,
        duration: 'Ready in 3 days',
        description: 'Animated cake, confetti, music, six photos and a gift-opening surprise.',
      },
      {
        label: 'Signature Birthday',
        price: 4000,
        duration: 'Ready in 2 days',
        description: 'Everything in Premium plus a custom message sequence and a shareable private link.',
      },
    ],
  },
  {
    slug: 'digital-christmas-gifts',
    demoSlug: 'christmas',
    title: 'Digital Christmas Gifts',
    packages: [
      {
        label: 'Classic Christmas',
        price: 1500,
        duration: 'Ready in 3 days',
        description: 'A festive greeting page with snowfall and a written message.',
      },
      {
        label: 'Premium Christmas',
        price: 2500,
        duration: 'Ready in 3 days',
        description: 'Glowing tree, animated gifts, music, six photos and a gift-opening reveal.',
      },
      {
        label: 'Signature Christmas',
        price: 4000,
        duration: 'Ready in 2 days',
        description: 'Everything in Premium plus a family photo album and a shareable private link.',
      },
    ],
  },
  {
    slug: 'romantic-gifts-girlfriend-proposals',
    demoSlug: 'romantic',
    title: 'Romantic Gifts & Girlfriend Proposals',
    packages: [
      {
        label: 'Classic Romantic',
        price: 1500,
        duration: 'Ready in 3 days',
        description: 'A romantic page with an animated love letter and one photo.',
      },
      {
        label: 'Premium Romantic',
        price: 2500,
        duration: 'Ready in 3 days',
        description: 'Love letter, six photos, music and an animated envelope reveal.',
      },
      {
        label: 'Signature Proposal',
        price: 4000,
        duration: 'Ready in 2 days',
        description: 'A full proposal experience with a private link and a personal message sequence.',
      },
    ],
  },
  {
    slug: 'digital-genna-gifts',
    demoSlug: 'genna',
    title: 'Digital Genna Gifts',
    packages: [
      {
        label: 'Classic Genna',
        price: 1500,
        duration: 'Ready in 3 days',
        description: 'A Genna greeting page with an Ethiopian Christmas scene and a written wish.',
      },
      {
        label: 'Premium Genna',
        price: 2500,
        duration: 'Ready in 3 days',
        description: 'The interactive Genna village, the Genna game, gifts, music and six photos.',
      },
      {
        label: 'Signature Genna',
        price: 4000,
        duration: 'Ready in 2 days',
        description: 'Everything in Premium plus a family greeting sequence and a shareable private link.',
      },
    ],
  },
];

/** Address styles offered in the order form. */
export const GIFT_THEMES = [
  'Pastel and playful',
  'Gold and elegant',
  'Warm and festive',
  'Soft blush and ivory',
  'Neon night',
  'Minimal white',
];

/** Music styles offered in the order form. */
export const GIFT_MUSIC_PREFERENCES = [
  'Soft piano',
  'Upbeat and joyful',
  'Festive bells',
  'Romantic strings',
  'No music',
];

/** Largest accepted recipient photo, as a data URL string length. */
export const GIFT_PHOTO_MAX_CHARS = 140000;
/** Largest decoded photo, in bytes. */
export const GIFT_PHOTO_MAX_BYTES = 100000;
/** Only these image formats are accepted, and only as a base64 data URL. */
export const GIFT_PHOTO_PATTERN = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

export function findGiftService(slug) {
  return GIFT_SERVICES.find((service) => service.slug === slug) ?? null;
}

export function findGiftServiceByDemo(demoSlug) {
  return GIFT_SERVICES.find((service) => service.demoSlug === demoSlug) ?? null;
}

export function findGiftPackage(slug, label) {
  return findGiftService(slug)?.packages.find((item) => item.label === label) ?? null;
}
