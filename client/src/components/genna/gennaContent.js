/**
 * Text content for the interactive Ethiopian Genna (Christmas) experience.
 *
 * Kept in one plain module so the page, the 3D village and the game agree on
 * ids and wording. Amharic greetings are written in Ethiopic script with a
 * transliteration and an English meaning.
 */
export const GENNA_GREETINGS = [
  {
    am: 'መልካም ገና',
    translit: 'Melkam Genna',
    en: 'Merry Genna — Merry Christmas',
  },
  {
    am: 'እንኳን ለገና በዓል በሰላም አደረሳችሁ',
    translit: "Enkuan le Genna be'al be selam aderesachu",
    en: 'Welcome to the Genna feast in peace',
  },
  {
    am: 'የገና በዓል ደስ ይበል',
    translit: "Ye Genna be'al des yibel",
    en: 'May the Genna feast bring you joy',
  },
];

/** The three clickable gift boxes in the village. */
export const GENNA_GIFTS = [
  {
    id: 'green',
    am: 'መልካም ገና',
    heading: 'Melkam Genna!',
    text: 'May your home be full of light, and your table full of people you love.',
  },
  {
    id: 'gold',
    am: 'የገና በዓል ደስ ይበል',
    heading: 'Joy to your house!',
    text: 'May the joy the shepherds carried on the first Genna night stay in your family all year.',
  },
  {
    id: 'red',
    am: 'እንኳን በሰላም',
    heading: 'Peace to you!',
    text: 'May this Genna bring peace to your heart, health to your family and warmth to every guest.',
  },
];

/** The four glowing collectibles hidden around the village. */
export const GENNA_TREASURES = [
  {
    id: 'jebena',
    name: 'Jebena',
    am: 'ጀበና',
    text: 'The clay coffee pot. In Ethiopia, the coffee ceremony is how a welcome is spoken.',
  },
  {
    id: 'dula',
    name: 'Genna stick',
    am: 'የገና ዱላ',
    text: 'The curved wooden stick, called genna or dula, that the shepherds struck in joy on the first Christmas night.',
  },
  {
    id: 'mesob',
    name: 'Mesob',
    am: 'መሶብ',
    text: 'The woven basket that holds injera for family and guests at the Genna meal.',
  },
  {
    id: 'adey',
    name: 'Adey Abeba',
    am: 'አደይ አበባ',
    text: 'The yellow daisy of the Ethiopian highlands. It blooms in the dry season and signals the feast days.',
  },
];

/** Short facts used on the introduction screen. */
export const GENNA_FACTS = [
  {
    title: 'Genna (ገና)',
    text: 'Ethiopian Orthodox Christmas, celebrated on 7 January after the 43-day fast.',
  },
  {
    title: 'Ye Genna Chewata',
    text: 'A joyful stick-and-ball game. Two teams strike a wooden ball, the rur, with curved sticks.',
  },
  {
    title: 'Chibo and coffee',
    text: 'A bonfire on Christmas Eve and a shared coffee ceremony bring the village together.',
  },
];
