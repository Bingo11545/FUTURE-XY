/**
 * Personalized Digital Gifts: catalog entries, demo routes and landing copy.
 *
 * The three service records are merged into `services.js`, so the existing
 * Services page, service pages, navigation, sitemap and prerender step pick
 * them up without extra wiring. Prices and packages come from the shared gift
 * catalog so the order form, the service cards and the API cannot disagree.
 */
// Imported by relative path: the sitemap and prerender scripts load this file
// with plain Node, which cannot parse the shared JSX entry point.
import {
  GIFT_CATEGORY,
  findGiftService,
} from '../../../shared/src/constants/giftCatalog.js';

const packagesFor = (slug) => (findGiftService(slug)?.packages ?? []).map((item) => ({ ...item }));

const priceFrom = (slug) => Math.min(...(findGiftService(slug)?.packages ?? []).map((item) => item.price));

export const giftDemos = [
  {
    slug: 'birthday',
    route: '/services/digital-gifts/birthday',
    serviceSlug: 'digital-birthday-gifts',
    label: 'Birthday',
    title: 'Digital Birthday Gift',
    heading: 'Happy Birthday, Sarah!',
    cta: 'Open Your Birthday Surprise',
    summary:
      'Animated cake and candles, confetti, floating balloons, a photo gallery, music and a gift box that opens into a heartfelt message.',
    image: '/gifts/birthday-cover.webp',
    imageAlt:
      'Pink birthday cake with lit candles, pastel balloons and gold confetti on a cream table',
    accent: '#ff7ab8',
    themeLabel: 'Joyful, colourful, elegant',
  },
  {
    slug: 'christmas',
    route: '/services/digital-gifts/christmas',
    serviceSlug: 'digital-christmas-gifts',
    label: 'Christmas',
    title: 'Digital Christmas Gift',
    heading: 'Merry Christmas, Sarah!',
    cta: 'Open Your Christmas Gift',
    summary:
      'Falling snow, a glowing tree, animated gift boxes, festive music, family photos and a warm personalised Christmas message.',
    image: '/gifts/christmas-cover.webp',
    imageAlt:
      'Christmas tree with warm fairy lights, wrapped cream and burgundy gifts and snowfall outside a window',
    accent: '#f2c14e',
    themeLabel: 'Festive, warm, magical',
  },
  {
    slug: 'genna',
    route: '/services/digital-gifts/genna',
    serviceSlug: 'digital-genna-gifts',
    label: 'Genna',
    title: 'Digital Genna Gift',
    heading: 'Melkam Genna, Selam!',
    cta: 'Enter the Genna Village',
    summary:
      'An interactive Ethiopian Christmas village: a glowing ensete tree, tukul houses, a chibo bonfire, the Genna stick game, hidden gifts, Amharic greetings and festive music.',
    image: '/gifts/genna-cover.webp',
    imageAlt:
      'Ethiopian Genna village at night with tukul huts, a glowing ensete tree, a bonfire and people in white netela shawls',
    accent: '#f2c14e',
    themeLabel: 'Cultural, interactive, game-like',
  },
  {
    slug: 'romantic',
    route: '/services/digital-gifts/romantic',
    serviceSlug: 'romantic-gifts-girlfriend-proposals',
    label: 'Romantic',
    title: 'Romantic Gift & Proposal',
    heading: 'Someone Has Something Special to Ask You...',
    cta: 'Open the Love Letter',
    summary:
      'Floating hearts and petals, an interactive love letter, a photo memory gallery, music, an envelope reveal and a respectful proposal moment.',
    image: '/gifts/romantic-cover.webp',
    imageAlt:
      'Blush roses, an open love letter with a wax seal, soft silk fabric and falling petals',
    accent: '#f0899b',
    themeLabel: 'Soft, elegant, emotional',
  },
];

export const getGiftDemo = (slug) => giftDemos.find((demo) => demo.slug === slug) ?? null;

const giftCatalog = [
  {
    slug: 'digital-birthday-gifts',
    demoSlug: 'birthday',
    title: 'Digital Birthday Gifts',
    icon: 'gift',
    shortDescription:
      'A personalised birthday website with an animated cake, confetti, photos, music and a surprise gift reveal.',
    features: [
      'Recipient name on every screen',
      'Animated cake and candles',
      'Confetti, balloons and transitions',
      'Photo gallery with your pictures',
      'Background music with play and pause',
      'Gift box opening and final message',
    ],
    benefits: [
      'A gift that opens from any phone link',
      'No app and no account needed',
      'Your words and photos, not a template card',
    ],
    seoTitle: 'Digital Birthday Gifts in Ethiopia',
    seoDescription:
      'Send a personalised digital birthday gift from FUTURE XY. An animated birthday website with cake, confetti, photos, music and a surprise gift reveal.',
    keywords: [
      'Digital Birthday Gift Ethiopia',
      'Online Birthday Gift',
      'Personalised Birthday Website',
      'Birthday Gift Addis Ababa',
    ],
    related: ['digital-christmas-gifts', 'romantic-gifts-girlfriend-proposals', 'website-development'],
    priceFrom: priceFrom('digital-birthday-gifts'),
    packages: packagesFor('digital-birthday-gifts'),
    demoPath: '/services/digital-gifts/birthday',
    image: '/gifts/birthday-cover.webp',
    h1: 'Digital Birthday Gifts',
    intro: [
      'A birthday message in a chat window is read once and buried by tomorrow. A small birthday website opens with the recipient name, an animated cake, a gallery of shared photos and a message written for one person. It stays on their phone for as long as the link does.',
      'FUTURE XY builds each birthday gift from the details you send: the name, the wish, the photos, the colours and the music. You review the finished experience before it is delivered.',
    ],
    problems: [
      {
        title: 'A card that looks like every other card',
        text: 'Printed cards are lovely, but they cannot hold photos, music or motion. The personal part disappears into a drawer.',
      },
      {
        title: 'Distance makes a party hard',
        text: 'Family and friends are often in another city. A link works across any distance and any time zone.',
      },
      {
        title: 'Last-minute planning',
        text: 'A digital gift can be prepared, reviewed and sent in days instead of waiting for a courier.',
      },
    ],
    deliverables: [
      {
        title: 'Opening screen',
        text: 'A birthday landing screen with the recipient name and a single button that starts the experience.',
      },
      {
        title: 'Animated cake and candles',
        text: 'A cake scene where the candles can be blown out, followed by confetti and a short wish.',
      },
      {
        title: 'Photo gallery',
        text: 'A gallery of your chosen photos with captions and lazy-loaded, compressed images.',
      },
      {
        title: 'Music player',
        text: 'A play and pause control with a quiet fallback when the browser blocks automatic audio.',
      },
      {
        title: 'Gift-opening surprise',
        text: 'An animated gift box that opens into the final message you wrote.',
      },
      {
        title: 'Private shareable link',
        text: 'One link you can send on WhatsApp or Telegram, tested on desktop and mobile.',
      },
    ],
    audience: [
      'People sending a gift to a partner, friend or family member',
      'People living away from the person celebrating',
      'Anyone who wants something more personal than a chat message',
    ],
    process: [
      { title: 'Send the details', text: 'Share the name, message, photos, theme and music choice in the order form.' },
      { title: 'We build it', text: 'The experience is prepared with your content and set to the agreed theme.' },
      { title: 'You review it', text: 'You receive a preview link and request any change to wording or photos.' },
      { title: 'You send it', text: 'The final link is delivered on the day you choose.' },
    ],
    faqs: [
      {
        question: 'How long does a digital birthday gift take?',
        answer:
          'Most gifts are ready in three days and Signature gifts in two. Tell us the date in the order form and we confirm the delivery time before work starts.',
      },
      {
        question: 'Can I choose the photos and the message?',
        answer:
          'Yes. The order form collects the personal message, the recipient name and an optional photo. We may ask for more photos if the package includes a gallery.',
      },
      {
        question: 'Does the music play by itself?',
        answer:
          'Browsers block sound until the visitor interacts with the page. The gift opens with a music button, and the experience works fully without sound.',
      },
      {
        question: 'Who can open the link?',
        answer:
          'Anyone with the link can open it. We do not list gift links in search engines, and the link is only shared with you.',
      },
    ],
  },
  {
    slug: 'digital-christmas-gifts',
    demoSlug: 'christmas',
    title: 'Digital Christmas Gifts',
    icon: 'snowflake',
    shortDescription:
      'A warm Christmas website with snowfall, a glowing tree, animated gifts, photos, music and a personal greeting.',
    features: [
      'Personalised Christmas greeting',
      'Animated snowfall',
      'Glowing tree and lights',
      'Animated gift boxes',
      'Photo memories section',
      'Christmas music with play and pause',
    ],
    benefits: [
      'A festive greeting the family can open together',
      'Works on any phone or laptop',
      'Photos and words kept in one place',
    ],
    seoTitle: 'Digital Christmas Gifts in Ethiopia',
    seoDescription:
      'Order a personalised digital Christmas gift from FUTURE XY. A festive website with snowfall, a glowing tree, animated gifts, photos, music and your greeting.',
    keywords: [
      'Digital Christmas Gift',
      'Personalised Christmas Greeting',
      'Online Christmas Card',
      'Christmas Gift Ethiopia',
    ],
    related: ['digital-genna-gifts', 'digital-birthday-gifts', 'romantic-gifts-girlfriend-proposals'],
    priceFrom: priceFrom('digital-christmas-gifts'),
    packages: packagesFor('digital-christmas-gifts'),
    demoPath: '/services/digital-gifts/christmas',
    image: '/gifts/christmas-cover.webp',
    h1: 'Digital Christmas Gifts',
    intro: [
      'Christmas messages arrive in groups and get lost between them. A small festive website opens with snow, a lit tree and a greeting with the recipient name on it. It is one link, and it feels like a gift rather than a notification.',
      'FUTURE XY prepares each Christmas gift with your greeting, your photos and the colours you prefer. The finished page is reviewed by you before it is shared.',
    ],
    problems: [
      {
        title: 'Group messages hide the personal ones',
        text: 'The same greeting sent to twenty people reads as a broadcast. A dedicated page is clearly for one person or one family.',
      },
      {
        title: 'Photos are scattered',
        text: 'Pictures from the year sit across several phones. A gallery collects the chosen few in one place.',
      },
      {
        title: 'A card cannot move',
        text: 'Snowfall, a tree that glows and gifts that open make the message feel like an occasion.',
      },
    ],
    deliverables: [
      {
        title: 'Festive landing screen',
        text: 'A Christmas scene with the recipient name and one clear button to open the gift.',
      },
      {
        title: 'Snowfall and glowing tree',
        text: 'Animated snow and a tree with warm lights, built with CSS so it stays light on mobile data.',
      },
      {
        title: 'Animated gift boxes',
        text: 'Gift boxes under the tree that open into your personal Christmas message.',
      },
      {
        title: 'Photo memories',
        text: 'A memories section for the family photos you choose, with descriptive captions.',
      },
      {
        title: 'Christmas music',
        text: 'A play and pause control for the festive track, with a clear fallback when sound is blocked.',
      },
      {
        title: 'Private shareable link',
        text: 'A single link tested on desktop and mobile and ready to send on the day.',
      },
    ],
    audience: [
      'Families sending a greeting to relatives abroad',
      'Teams sending a warm end-of-year message to a colleague',
      'Anyone who wants a festive page with real photos',
    ],
    process: [
      { title: 'Send the details', text: 'Share the greeting, the recipient name, photos and colour preference.' },
      { title: 'We build it', text: 'The festive experience is prepared and set to your colours.' },
      { title: 'You review it', text: 'You check the preview and ask for wording changes.' },
      { title: 'You send it', text: 'The final link arrives on the date you choose.' },
    ],
    faqs: [
      {
        question: 'Can I send one gift to a whole family?',
        answer:
          'Yes. Give the family name in the recipient field and choose a greeting that addresses everyone. The photo section works well for family pictures.',
      },
      {
        question: 'Is the music copyrighted?',
        answer:
          'We use original or properly licensed music. If you have a track you own the rights to, send it and we will confirm that it can be used.',
      },
      {
        question: 'How long does it take?',
        answer:
          'Most Christmas gifts are ready in three days and Signature gifts in two. Order earlier in December so the delivery date is comfortable.',
      },
      {
        question: 'Does it work without sound?',
        answer:
          'Yes. Every scene is complete without audio, and the music button appears only as an option.',
      },
    ],
  },
  {
    slug: 'digital-genna-gifts',
    demoSlug: 'genna',
    title: 'Digital Genna Gifts',
    icon: 'sparkles',
    shortDescription:
      'An interactive Ethiopian Genna village with a glowing ensete tree, tukul houses, a bonfire, the traditional Genna stick game, hidden gifts and festive music.',
    features: [
      'Personalised Amharic and English Genna greeting',
      'Interactive 3D Ethiopian village',
      'Playable Genna stick game with three levels',
      'Clickable gifts and hidden treasures',
      'Traditional music with play, pause and mute',
      'Photo memories and a written message',
    ],
    benefits: [
      'A Genna greeting that feels like a place, not a card',
      'A game the whole family can play together',
      'Opens from one link on any phone or laptop',
    ],
    seoTitle: 'Digital Genna Gifts — Ethiopian Christmas Experience',
    seoDescription:
      'Order a personalised digital Genna gift from FUTURE XY. An interactive Ethiopian Christmas village with the Genna stick game, gifts, Amharic greetings, music and your message.',
    keywords: [
      'Digital Genna Gift',
      'Ethiopian Christmas Gift',
      'Genna Game Online',
      'Melkam Genna Greeting',
    ],
    related: ['digital-christmas-gifts', 'digital-birthday-gifts', 'romantic-gifts-girlfriend-proposals'],
    priceFrom: priceFrom('digital-genna-gifts'),
    packages: packagesFor('digital-genna-gifts'),
    demoPath: '/services/digital-gifts/genna',
    image: '/gifts/genna-cover.webp',
    imageAlt:
      'Ethiopian Genna village at night with tukul huts, a glowing ensete tree, a bonfire and people in white netela shawls',
    h1: 'Digital Genna Gifts',
    intro: [
      'Genna (ገና) is the Ethiopian Christmas: a night of light, a shared meal and the joyful stick game the shepherds played when they heard the good news. A digital Genna gift turns your greeting into that village, with the recipient name on the screen.',
      'FUTURE XY builds each Genna gift with your message, your photos, the colours you choose and the names of the people celebrating. You review the finished experience before it is sent.',
    ],
    problems: [
      {
        title: 'A generic Christmas card',
        text: 'A copied festive image does not carry Ethiopian culture, your family or your words.',
      },
      {
        title: 'Family spread across cities',
        text: 'One link brings everyone into the same village at the same time, from anywhere.',
      },
      {
        title: 'Children and elders together',
        text: 'A game, glowing gifts and Amharic greetings give every age something to enjoy.',
      },
    ],
    deliverables: [
      {
        title: 'Genna village scene',
        text: 'A 3D Ethiopian village with tukul houses, an ensete tree strung with lights, a chibo bonfire and animated villagers.',
      },
      {
        title: 'Playable Genna game',
        text: 'A simplified, family-friendly stick game with three levels, sound effects, a score and a timer.',
      },
      {
        title: 'Gifts and hidden treasures',
        text: 'Clickable gift boxes and glowing collectibles that tell the story of the Genna feast.',
      },
      {
        title: 'Amharic and English greetings',
        text: 'Personalised greetings in Ethiopic script with English translations, plus your own message card.',
      },
      {
        title: 'Music player',
        text: 'A play, pause and mute control with the track title and status. Sound never starts by itself.',
      },
      {
        title: 'Private shareable link',
        text: 'One link tested on phone and desktop, ready to send on the day of the feast.',
      },
    ],
    audience: [
      'Families sending a Genna greeting to relatives abroad',
      'Friends who want a fun, playable Christmas message',
      'Teams and communities celebrating Ethiopian Christmas together',
    ],
    process: [
      { title: 'Send the details', text: 'Share the greeting, the recipient name, photos, colours and any special message.' },
      { title: 'We build it', text: 'The village experience is prepared with your content and music.' },
      { title: 'You review it', text: 'You open the preview link and ask for wording or photo changes.' },
      { title: 'You send it', text: 'The final link arrives on the date you choose.' },
    ],
    faqs: [
      {
        question: 'What is Genna?',
        answer:
          'Genna (ገና) is Ethiopian Orthodox Christmas, celebrated on 7 January. The name also belongs to the traditional stick-and-ball game played on that day.',
      },
      {
        question: 'Does the music play by itself?',
        answer:
          'No. Browsers block sound until a visitor acts. The track starts only when the visitor presses Start or Play, and can be paused or muted at any time.',
      },
      {
        question: 'Does the game work on a phone?',
        answer:
          'Yes. The game has a joystick and a Strike button for touch screens, and keyboard controls on desktop. It also works with reduced-motion settings.',
      },
      {
        question: 'Can I send one gift to a whole family?',
        answer:
          'Yes. Give the family name as the recipient and write a greeting that addresses everyone. Photos and colours are set from your order details.',
      },
    ],
  },
  {
    slug: 'romantic-gifts-girlfriend-proposals',
    demoSlug: 'romantic',
    title: 'Romantic Gifts & Girlfriend Proposals',
    icon: 'heart',
    shortDescription:
      'A soft romantic website with an interactive love letter, photo memories, music and a respectful proposal moment.',
    features: [
      'Romantic personalised landing page',
      'Animated hearts and petals',
      'Interactive love letter',
      'Photo memories gallery',
      'Soft background music',
      'Envelope reveal and proposal question',
    ],
    benefits: [
      'A private moment, shared by one link',
      'Every word is written for one person',
      'A respectful "No" path, never a trap',
    ],
    seoTitle: 'Romantic Gifts and Girlfriend Proposals',
    seoDescription:
      'Order a romantic digital gift or a girlfriend proposal experience from FUTURE XY. Love letter, photo memories, music and a gentle, respectful proposal moment.',
    keywords: [
      'Romantic Digital Gift',
      'Girlfriend Proposal Website',
      'Love Letter Online',
      'Proposal Idea Ethiopia',
    ],
    related: ['digital-birthday-gifts', 'digital-christmas-gifts', 'website-development'],
    priceFrom: priceFrom('romantic-gifts-girlfriend-proposals'),
    packages: packagesFor('romantic-gifts-girlfriend-proposals'),
    demoPath: '/services/digital-gifts/romantic',
    image: '/gifts/romantic-cover.webp',
    h1: 'Romantic Gifts & Girlfriend Proposals',
    intro: [
      'Some things are difficult to say out loud the first time. A quiet page with a letter, a few photos and one question gives the moment room. The words stay on the screen, and the person reading them can take their time.',
      'FUTURE XY builds romantic gifts and proposal experiences with your letter, your photos and your choice of colours and music. The question is always optional to answer, and the "No" path is treated with care.',
    ],
    problems: [
      {
        title: 'The words disappear in a chat',
        text: 'A long message gets read in a hurry. A page gives the letter space, typography and a beginning and an end.',
      },
      {
        title: 'Public proposals can feel like pressure',
        text: 'A private link lets the person read, think and answer without an audience.',
      },
      {
        title: 'Photos are the story',
        text: 'A small gallery of shared moments says more than a paragraph of description.',
      },
    ],
    deliverables: [
      {
        title: 'Romantic opening screen',
        text: 'A soft landing page with the recipient name and one button that opens the letter.',
      },
      {
        title: 'Animated envelope and letter',
        text: 'An envelope that opens into the letter you wrote, with reading-friendly typography.',
      },
      {
        title: 'Photo memories',
        text: 'A gallery of your chosen photos with captions, compressed and lazy-loaded.',
      },
      {
        title: 'Soft music',
        text: 'A play and pause control for a gentle track, with sound off by default.',
      },
      {
        title: 'Proposal question',
        text: 'A clear question with two real answers. Choosing "No" shows a kind message and never blocks the exit.',
      },
      {
        title: 'Private shareable link',
        text: 'One link, tested on desktop and mobile, that you can send when the moment is right.',
      },
    ],
    audience: [
      'People planning a private proposal',
      'Couples marking an anniversary or a long-distance moment',
      'Anyone who wants to say something important in writing',
    ],
    process: [
      { title: 'Send the details', text: 'Share the letter, the recipient name, photos and the music choice.' },
      { title: 'We build it', text: 'The experience is prepared with a soft, readable design.' },
      { title: 'You review it', text: 'You read the preview and adjust the wording until it sounds like you.' },
      { title: 'You share it', text: 'The final link is delivered when you choose.' },
    ],
    faqs: [
      {
        question: 'Can the person choose "No"?',
        answer:
          'Yes, always. Both buttons work. Choosing "No" shows a respectful message and the page stays usable. There is no trick that removes the option.',
      },
      {
        question: 'Is the proposal page public?',
        answer:
          'No. The link is not listed in search engines or in the sitemap. Only people with the link can open it.',
      },
      {
        question: 'Can I write the letter myself?',
        answer:
          'Yes, and we recommend it. Send your own words in the order form. We can help with structure, but the voice stays yours.',
      },
      {
        question: 'What photos work best?',
        answer:
          'Clear, well-lit photos of shared moments work best. Send up to six for the Premium and Signature packages.',
      },
    ],
  },
];

export const giftServices = giftCatalog.map((service) => ({
  ...service,
  category: GIFT_CATEGORY,
}));

export const giftsHowItWorks = [
  {
    step: '01',
    title: 'Choose a gift',
    text: 'Pick birthday, Christmas, Genna or romantic, then choose the package that matches the photos and extras you want.',
  },
  {
    step: '02',
    title: 'Send your details',
    text: 'Add the recipient name, your message, an optional photo, the theme, colours and music preference.',
  },
  {
    step: '03',
    title: 'We build and you review',
    text: 'You receive a preview link within the agreed time. Changes to wording and photos are included before delivery.',
  },
  {
    step: '04',
    title: 'Share the link',
    text: 'The finished gift opens on any phone or laptop. Send it on WhatsApp or Telegram at the right moment.',
  },
];

export const giftsFaqs = [
  {
    question: 'What is a personalised digital gift?',
    answer:
      'It is a small website made for one person. It opens from a link and contains the name, message, photos and music you choose, with animation and music controls instead of a static card.',
  },
  {
    question: 'How much does a digital gift cost?',
    answer:
      'Classic gifts start at 1,500 ETB, Premium at 2,500 ETB and Signature at 4,000 ETB. The exact package and price are confirmed in writing before work starts.',
  },
  {
    question: 'Can I see the gift before it is sent?',
    answer:
      'Yes. Every order includes a preview link. You review the wording and photos, and we correct anything that does not sound right.',
  },
  {
    question: 'Does the gift work on mobile phones?',
    answer:
      'Yes. Each experience is designed for a phone first and tested on desktop. It needs a modern browser and an internet connection.',
  },
  {
    question: 'Can I use my own photos and music?',
    answer:
      'Photos are part of every package. For music we use original or licensed tracks. If you own the rights to a specific song, tell us and we will confirm whether it can be used.',
  },
  {
    question: 'Is my personal information private?',
    answer:
      'Your order details and photo are stored for the order only. They are visible to FUTURE XY staff in the dashboard and are never published on the public site.',
  },
];

export const giftsSeo = {
  title: 'Personalized Digital Gifts in Ethiopia',
  description:
    'Turn your feelings into digital memories. Personalised birthday, Christmas, Genna and romantic gifts with photos, music and animation, built by FUTURE XY in Ethiopia.',
  keywords: [
    'Personalized Digital Gifts',
    'Digital Gift Ethiopia',
    'Online Birthday Gift',
    'Digital Christmas Gift',
    'Ethiopian Genna Gift',
    'Girlfriend Proposal Website',
  ],
};
