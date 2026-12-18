import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAmbientMusic } from '../../components/gifts/useAmbientMusic.js';
import { Balloons, Confetti, Glow } from '../../components/gifts/effects.jsx';
import { DemoChrome } from '../../components/gifts/DemoChrome.jsx';
import { GiftMessageModal } from '../../components/gifts/GiftMessageModal.jsx';
import { PhotoGallery } from '../../components/gifts/PhotoGallery.jsx';
import { readGiftDemoParams } from '../../components/gifts/giftPersonalization.js';
import { BloomBurst, Flower, FlowerCluster, FlowerFrame, PetalRain } from '../../components/gifts/flowers.jsx';
import { usePageVisibility, useScrollParallax } from '../../components/gifts/useSceneMotion.js';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import { clientEnv } from '../../config/env.js';

const PATH = '/services/digital-gifts/birthday';
const COVER = '/gifts/birthday-cover.webp';

const memories = [
  {
    src: '/gifts/birthday-memory-1.webp',
    alt: 'Friends holding sparklers above a birthday cake in a warmly lit room',
    caption: 'The kind of evening nobody wants to end.',
  },
  {
    src: '/gifts/birthday-memory-2.webp',
    alt: 'Handwritten birthday card beside a small vase of pink roses and confetti',
    caption: 'A few words, kept on paper.',
  },
  {
    src: COVER,
    alt: 'Birthday cake with pink candles, pastel balloons and gold confetti',
    caption: 'Cake first. Always.',
  },
];

const DEFAULT_MESSAGE = `You make ordinary days feel lighter, and the people around you are better for it. This page is only a small piece of that.

Here is to another year of late conversations, good food and the plans you keep pretending are secret.`;

const DEMO_DEFAULTS = {
  name: 'Sarah',
  from: 'Someone who loves you',
  message: DEFAULT_MESSAGE,
};

/** Flowers that sit around the cake, not over the candles or the text. */
const cakeFlowers = [
  { left: '1%', top: '58%', size: 62, kind: 'blossom', tone: 'blush', delay: 0.15, rotate: -18 },
  { left: '84%', top: '50%', size: 54, kind: 'rose', tone: 'rose', delay: 0.3, rotate: 16 },
  { left: '12%', top: '84%', size: 40, kind: 'daisy', tone: 'gold', delay: 0.45, rotate: 8 },
  { left: '72%', top: '88%', size: 46, kind: 'blossom', tone: 'violet', delay: 0.55, rotate: -12 },
  { left: '88%', top: '8%', size: 32, kind: 'daisy', tone: 'daisy', delay: 0.65, rotate: 24 },
];

const cardFlowers = [
  { left: '2%', top: '6%', size: 44, kind: 'blossom', tone: 'blush', delay: 0.1, rotate: -20 },
  { left: '90%', top: '10%', size: 38, kind: 'rose', tone: 'rose', delay: 0.22, rotate: 18 },
  { left: '4%', top: '88%', size: 36, kind: 'daisy', tone: 'gold', delay: 0.3, rotate: 10 },
  { left: '86%', top: '84%', size: 50, kind: 'blossom', tone: 'violet', delay: 0.4, rotate: -14 },
];

const clean = (value, fallback) => {
  const text = String(value ?? '').replace(/[<>]/g, '').trim().slice(0, 40);
  return text || fallback;
};

export function BirthdayGiftPage() {
  const [params] = useSearchParams();
  const personal = readGiftDemoParams(params, DEMO_DEFAULTS);
  const music = useAmbientMusic('birthday');
  const visible = usePageVisibility();
  const rootRef = useRef(null);
  useScrollParallax(rootRef);

  const [name, setName] = useState(personal.name);
  const from = personal.from;
  const photos = personal.photos ?? memories;
  const themeStyle = personal.accent ? { '--gd-accent': personal.accent } : undefined;
  const [stage, setStage] = useState('cover');
  const [candlesOut, setCandlesOut] = useState(false);
  const [boxOpen, setBoxOpen] = useState(false);
  const [messageOpen, setMessageOpen] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const cakeRef = useRef(null);
  const giftRef = useRef(null);
  const timerRef = useRef(null);

  const canonical = clientEnv.siteUrl ? `${clientEnv.siteUrl}${PATH}` : PATH;

  usePageMeta({
    title: 'Digital Birthday Gift — Live Demo',
    description:
      'Open a live personalised birthday gift: an animated cake with blooming flowers, confetti, balloons, a personalised message card, a photo gallery and music.',
    canonicalPath: PATH,
    image: COVER,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Digital Services', path: '/services' },
      { name: 'Personalized Digital Gifts', path: '/services/digital-gifts' },
      { name: 'Birthday demo', path: PATH },
    ],
    structuredData: {
      '@type': 'CreativeWork',
      name: 'Digital Birthday Gift demo',
      description: 'An interactive personalised birthday gift experience by FUTURE XY.',
      genre: 'Digital gift',
      url: canonical,
      image: clientEnv.siteUrl ? `${clientEnv.siteUrl}${COVER}` : COVER,
    },
  });

  // Scrolling is skipped when the visitor prefers reduced motion.
  useEffect(() => {
    const target = stage === 'cake' ? cakeRef.current : stage === 'gift' ? giftRef.current : null;
    if (!target) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }, [stage]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const begin = () => {
    setStage('cake');
    music.effect('open');
  };

  const blowCandles = () => {
    if (candlesOut) return;
    setCandlesOut(true);
    music.effect('celebrate');
    timerRef.current = window.setTimeout(() => setStage('gift'), 1300);
  };

  // The lid lifts first, then the personal message card opens over the scene.
  const openGift = () => {
    if (boxOpen) return;
    setBoxOpen(true);
    music.effect('celebrate');
    timerRef.current = window.setTimeout(() => setMessageOpen(true), 900);
  };

  const closeMessage = () => {
    setMessageOpen(false);
    setRevealed(true);
  };

  return (
    <div
      ref={rootRef}
      className={`gift-demo gift-demo--birthday${visible ? '' : ' is-paused'}`}
      data-theme={personal.theme || undefined}
      data-accent={personal.accent || undefined}
      style={themeStyle}
    >
      <DemoChrome demo={{ slug: 'birthday' }} music={music} tone="birthday" allowMusic={!personal.musicOff} />

      {/* Layer 1: light and colour. Layer 2: petals and balloons. */}
      <div className="bd-light" aria-hidden="true">
        <span className="bd-orb bd-orb--pink" />
        <span className="bd-orb bd-orb--cream" />
        <span className="bd-orb bd-orb--gold" />
        <span className="bd-rays" />
      </div>
      <Balloons count={7} />
      <PetalRain tone="rose" count={16} variant="soft" />
      <Confetti active={boxOpen} count={38} />

      <header className="bd-hero">
        <div className="bd-hero__copy">
          <span className="bd-kicker enter-up" style={{ '--d': '0.05s' }}>
            A little world, made just for you
          </span>
          <h1 className="bd-title enter-up" style={{ '--d': '0.16s' }}>
            Happy Birthday,
            <br />
            <span className="bd-title__name">{name}!</span>
          </h1>
          <p className="bd-lead enter-up" style={{ '--d': '0.28s' }}>
            Warm light, flowers and a cake with candles. There is a gift at the end, and a few words
            meant only for you.
          </p>

          <div className="bd-actions enter-up" style={{ '--d': '0.4s' }}>
            {stage === 'cover' ? (
              <button type="button" className="bd-btn bd-btn--glow" onClick={begin}>
                Open Your Birthday Surprise
              </button>
            ) : (
              <a className="bd-btn bd-btn--ghost" href="#bd-gift">
                Go to your gift
              </a>
            )}
          </div>

          <label className="bd-personalize enter-up" style={{ '--d': '0.5s' }}>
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

        <div className="bd-hero__stage">
          <div className="bd-scene enter-scale" style={{ '--d': '0.25s' }}>
            <Glow tone="warm" className="bd-scene__glow" />
            <FlowerCluster flowers={cakeFlowers} className="bd-scene__flowers" />
            <div className="bd-cake bd-cake--lux" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((candle) => (
                <span className="bd-cake__candle" key={candle}>
                  <span className="bd-cake__flame" />
                </span>
              ))}
              <span className="bd-cake__frosting" />
              <span className="bd-cake__tier bd-cake__tier--top" />
              <span className="bd-cake__tier bd-cake__tier--bottom" />
              <span className="bd-cake__plate" />
              <Flower size={26} kind="daisy" tone="daisy" delay={0.6} className="bd-cake__bloom bd-cake__bloom--1" />
              <Flower size={22} kind="blossom" tone="blush" delay={0.7} className="bd-cake__bloom bd-cake__bloom--2" />
              <Flower size={20} kind="rose" tone="rose" delay={0.8} className="bd-cake__bloom bd-cake__bloom--3" />
            </div>
            <p className="bd-scene__caption">Made for {name}</p>
          </div>
        </div>
      </header>

      <section className="bd-cake-section" ref={cakeRef} aria-labelledby="bd-cake-title">
        <div className="bd-cake-card">
          <FlowerFrame active={stage !== 'cover'} tone="blush" />
          <span className="bd-kicker">Chapter one</span>
          <h2 id="bd-cake-title" className="bd-h2">
            Make a wish, {name}
          </h2>
          <p className="bd-text">
            Close your eyes for a second. The candles are lit, the flowers are open and the room is
            quiet.
          </p>

          <div className={`bd-cake bd-cake--lux${candlesOut ? ' is-out' : ''}`} aria-hidden="true">
            {[0, 1, 2, 3, 4].map((candle) => (
              <span className="bd-cake__candle" key={candle}>
                <span className="bd-cake__flame" />
              </span>
            ))}
            <span className="bd-cake__frosting" />
            <span className="bd-cake__tier bd-cake__tier--top" />
            <span className="bd-cake__tier bd-cake__tier--bottom" />
            <span className="bd-cake__plate" />
          </div>

          <div className="bd-actions bd-actions--center">
            <button type="button" className="bd-btn" onClick={blowCandles} disabled={candlesOut}>
              {candlesOut ? 'Wish sent' : 'Blow out the candles'}
            </button>
          </div>

          {candlesOut ? (
            <p className="bd-note" role="status">
              Wish sent. Now, one more thing…
            </p>
          ) : null}
        </div>
      </section>

      <section
        className={`bd-gift-section${stage === 'gift' ? ' is-ready' : ''}`}
        id="bd-gift"
        ref={giftRef}
        aria-labelledby="bd-gift-title"
      >
        <div className={`bd-gift-card${boxOpen ? ' is-open' : ''}`}>
          <FlowerCluster active={boxOpen} flowers={cardFlowers} className="bd-gift-card__flowers" />
          <BloomBurst active={boxOpen} tone="blush" count={10} />
          <span className="bd-kicker">Chapter two</span>
          <h2 id="bd-gift-title" className="bd-h2">
            One more surprise
          </h2>
          <p className="bd-text">A small box, with your name on it.</p>

          <button
            type="button"
            className={`bd-box${boxOpen ? ' is-open' : ''}`}
            onClick={openGift}
            aria-expanded={boxOpen}
            aria-haspopup="dialog"
          >
            <span className="bd-box__glow" aria-hidden="true" />
            <span className="bd-box__lid" aria-hidden="true" />
            <span className="bd-box__body" aria-hidden="true" />
            <span className="bd-box__ribbon" aria-hidden="true" />
            <span className="bd-box__label">{boxOpen ? 'Opened with love' : 'Open the gift box'}</span>
          </button>

          {boxOpen ? (
            <div className="bd-actions bd-actions--center bd-after-open">
              <button type="button" className="bd-btn" onClick={() => setMessageOpen(true)}>
                Read the message again
              </button>
              {revealed ? (
                <a className="bd-btn bd-btn--ghost" href="#bd-gallery">
                  See your memories
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>

      {revealed ? (
        <div className="bd-gallery-wrap gift-reveal" id="bd-gallery">
          <PhotoGallery photos={photos} title={`A few memories with ${name}`} tone="birthday" />
        </div>
      ) : null}

      <section className="bd-closing" aria-labelledby="bd-closing-title">
        <div className="bd-divider" aria-hidden="true">
          <Flower size={26} kind="blossom" tone="blush" delay={0.1} />
          <Flower size={34} tone="rose" delay={0.2} />
          <Flower size={26} kind="blossom" tone="violet" delay={0.3} />
        </div>
        <h2 className="bd-h2" id="bd-closing-title">
          Happy birthday, {name}.
        </h2>
        <p className="bd-text">
          This demo shows the experience. A real gift carries your own words, your own photographs
          and the colours you choose.
        </p>
        <div className="bd-actions bd-actions--center">
          <a className="bd-btn" href="/services/digital-gifts?demo=birthday#order">
            Customize this gift
          </a>
          <a className="bd-btn bd-btn--ghost" href="/services/digital-gifts">
            See all gift demos
          </a>
        </div>
      </section>

      <GiftMessageModal
        open={messageOpen}
        tone="birthday"
        eyebrow="A birthday wish"
        title={`Happy birthday, ${name}!`}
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
