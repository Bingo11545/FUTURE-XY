import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAmbientMusic } from '../../components/gifts/useAmbientMusic.js';
import { Confetti } from '../../components/gifts/effects.jsx';
import { FlowerCluster } from '../../components/gifts/flowers.jsx';
import { DemoChrome } from '../../components/gifts/DemoChrome.jsx';
import { GiftMessageModal } from '../../components/gifts/GiftMessageModal.jsx';
import { PhotoGallery } from '../../components/gifts/PhotoGallery.jsx';
import { readGiftDemoParams } from '../../components/gifts/giftPersonalization.js';
import { ChristmasScene } from '../../components/gifts/ChristmasScene.jsx';
import { usePageVisibility, useScrollParallax } from '../../components/gifts/useSceneMotion.js';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { clientEnv } from '../../config/env.js';

const PATH = '/services/digital-gifts/christmas';
const COVER = '/gifts/christmas-cover.webp';

const memories = [
  {
    src: '/gifts/christmas-memory-1.webp',
    alt: 'Two mugs of hot chocolate on a wooden table with a knit blanket and glowing tree lights',
    caption: 'Hot chocolate, cold evening.',
  },
  {
    src: '/gifts/christmas-memory-2.webp',
    alt: 'Deep red Christmas gift with a gold ribbon under a snowy pine branch with warm lights',
    caption: 'The present nobody guessed.',
  },
  {
    src: COVER,
    alt: 'Decorated Christmas tree with warm fairy lights, wrapped gifts and snowfall outside',
    caption: 'The tree, every year.',
  },
];

const DEFAULT_MESSAGE = `Thank you for the year we had, for the small kindnesses and for the noise around the table.

May the next one be gentle with you, full of warm rooms and people who are glad you are in them.`;

const poinsettias = [
  { left: '-2%', top: '8%', size: 64, kind: 'poinsettia', tone: 'poinsettia', delay: 0.1, rotate: -14 },
  { left: '91%', top: '6%', size: 56, kind: 'poinsettia', tone: 'poinsettia', delay: 0.2, rotate: 16 },
  { left: '1%', top: '78%', size: 52, kind: 'poinsettia', tone: 'poinsettia', delay: 0.3, rotate: 8 },
  { left: '90%', top: '80%', size: 60, kind: 'poinsettia', tone: 'poinsettia', delay: 0.4, rotate: -10 },
];

const DEMO_DEFAULTS = {
  name: 'Sarah',
  from: 'Your family',
  message: DEFAULT_MESSAGE,
};

const clean = (value, fallback) => {
  const text = String(value ?? '').replace(/[<>]/g, '').trim().slice(0, 40);
  return text || fallback;
};

const hasWebGL = () => {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
  } catch {
    return false;
  }
};

export function ChristmasGiftPage() {
  const [params] = useSearchParams();
  const personal = readGiftDemoParams(params, DEMO_DEFAULTS);
  const music = useAmbientMusic('christmas');
  const visible = usePageVisibility();
  const reducedMotion = useReducedMotion();
  const rootRef = useRef(null);
  useScrollParallax(rootRef);

  const [name, setName] = useState(personal.name);
  const from = personal.from;
  const photos = personal.photos ?? memories;
  const themeStyle = personal.accent ? { '--gd-accent': personal.accent } : undefined;
  const [started, setStarted] = useState(false);
  const [selectedGift, setSelectedGift] = useState(null);
  const [opening, setOpening] = useState(false);
  const [messageOpen, setMessageOpen] = useState(false);
  const [celebrated, setCelebrated] = useState(false);
  const [webgl] = useState(() => (typeof document === 'undefined' ? true : hasWebGL()));
  const [quality] = useState(() =>
    typeof window === 'undefined' || window.innerWidth < 768 ? 'low' : 'high',
  );

  const timerRef = useRef(null);

  const canonical = clientEnv.siteUrl ? `${clientEnv.siteUrl}${PATH}` : PATH;

  usePageMeta({
    title: 'Digital Christmas Gift — Live Demo',
    description:
      'Open a live personalised Christmas gift: a 3D Christmas tree, glowing lights, falling snow, gift boxes, personal message card, festive music and warm wishes.',
    canonicalPath: PATH,
    image: COVER,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Digital Services', path: '/services' },
      { name: 'Personalized Digital Gifts', path: '/services/digital-gifts' },
      { name: 'Christmas demo', path: PATH },
    ],
    structuredData: {
      '@type': 'CreativeWork',
      name: 'Digital Christmas Gift demo',
      description: 'An interactive personalised Christmas greeting experience by FUTURE XY.',
      genre: 'Digital gift',
      url: canonical,
      image: clientEnv.siteUrl ? `${clientEnv.siteUrl}${COVER}` : COVER,
    },
  });

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const begin = () => {
    setStarted(true);
    music.effect('open');
  };

  const handleGiftClick = (id) => {
    if (selectedGift) return;
    setSelectedGift(id);
    setOpening(true);
    music.effect('celebrate');
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setMessageOpen(true), 1500);
  };

  const closeMessage = () => {
    setMessageOpen(false);
    setCelebrated(true);
    setOpening(false);
    setSelectedGift(null);
    music.effect('celebrate');
  };

  return (
    <div
      ref={rootRef}
      className={`gift-demo gift-demo--christmas${started ? ' is-lit' : ''}${celebrated ? ' is-celebrating' : ''}${visible ? '' : ' is-paused'}`}
      data-theme={personal.theme || undefined}
      data-accent={personal.accent || undefined}
      style={themeStyle}
    >
      <DemoChrome
        demo={{ slug: 'christmas' }}
        music={music}
        tone="christmas"
        allowMusic={!personal.musicOff}
      />

      {webgl ? (
        <ChristmasScene
          name={name}
          started={started}
          selectedGift={selectedGift}
          opening={opening}
          onGiftClick={handleGiftClick}
          onEnter={begin}
          quality={quality}
          visible={visible}
          reducedMotion={reducedMotion}
        />
      ) : (
        <>
          <div className="xm-fallback">
            <p>3D is not supported on this device. Please try a different browser.</p>
          </div>
          {!started ? (
            <div className="xm-enter xm-enter--fallback">
              <button type="button" className="xm-btn xm-btn--glow" onClick={begin}>
                Enter Christmas Wonderland
              </button>
            </div>
          ) : null}
        </>
      )}

      <div className="xm-hero xm-hero--overlay">
        <div className="xm-hero__copy">
          <span className="xm-kicker">A Christmas wish, written for you</span>
          <h1 className="xm-title">
            Merry Christmas,
            <br />
            <span className="xm-title__name">{name}!</span>
          </h1>
          <p className="xm-lead">
            Snow on the window, the tree already lit, and small gifts resting in the poinsettias. One of
            them has your name on it.
          </p>

          <label className="xm-personalize">
            Preview as
            <input
              type="text"
              value={name}
              maxLength={40}
              onChange={(event) => setName(clean(event.target.value, ''))}
              aria-label="Preview the gift with a recipient name"
              placeholder="Recipient name"
            />
          </label>
        </div>
      </div>

      <Confetti
        active={celebrated}
        count={36}
        colors={['#f6e3b4', '#e9c46a', '#f4f1de', '#c1121f', '#a8dadc']}
      />

      {celebrated ? (
        <div className="xm-gallery-wrap gift-reveal" id="xm-gallery">
          <FlowerCluster active flowers={poinsettias} className="xm-gallery-flowers" />
          <PhotoGallery photos={photos} title="Christmas memories" tone="christmas" />
        </div>
      ) : null}

      <section className="xm-closing" aria-labelledby="xm-closing-title">
        <h2 className="xm-h2" id="xm-closing-title">
          Merry Christmas, {name}.
        </h2>
        <p className="xm-text">
          This is the demo. A real gift carries your greeting, your family photos and the colours you
          choose.
        </p>
        <div className="xm-actions xm-actions--center">
          <a className="xm-btn" href="/services/digital-gifts?demo=christmas#order">
            Customize this gift
          </a>
          <a className="xm-btn xm-btn--ghost" href="/services/digital-gifts">
            See all gift demos
          </a>
        </div>
      </section>

      <GiftMessageModal
        open={messageOpen}
        tone="christmas"
        eyebrow="A Christmas message"
        title={`Merry Christmas, ${name}!`}
        paragraphs={personal.paragraphs}
        photo={photos[0] ?? null}
        accent={personal.accent}
        signature={`— ${from}`}
        closeLabel="Continue the celebration"
        onClose={closeMessage}
      />
    </div>
  );
}
