import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Gamepad2,
  Gift,
  Mail,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Confetti } from '../../components/gifts/effects.jsx';
import { GiftMessageModal } from '../../components/gifts/GiftMessageModal.jsx';
import {
  cleanGiftText,
  readGiftDemoParams,
} from '../../components/gifts/giftPersonalization.js';
import {
  usePageVisibility,
  useScrollParallax,
} from '../../components/gifts/useSceneMotion.js';
import {
  GENNA_FACTS,
  GENNA_GIFTS,
  GENNA_GREETINGS,
  GENNA_TREASURES,
} from '../../components/genna/gennaContent.js';
import {
  GENNA_TRACK,
  formatClock,
  useGennaMusic,
} from '../../components/genna/useGennaMusic.js';
import {
  disposeGennaSfx,
  playGennaSfx,
  setGennaSfxMuted,
} from '../../components/genna/gennaSfx.js';
import { GennaGame } from '../../components/genna/GennaGame.jsx';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { clientEnv } from '../../config/env.js';

// The 3D village is loaded only when this page opens, so the rest of the site
// never pays for Three.js.
const GennaVillage = lazy(() =>
  import('../../components/genna/GennaVillage.jsx').then((module) => ({
    default: module.GennaVillage,
  })),
);

const PATH = '/services/digital-gifts/genna';
const COVER = '/gifts/genna-cover.webp';

const DEFAULT_MESSAGE = `Melkam Genna! May the joy the shepherds carried on the first Genna night fill your home today.

May this year bring peace to your family, warmth to your table, and coffee that is always shared.`;

const DEMO_DEFAULTS = {
  name: 'Selam',
  from: 'Your family',
  message: DEFAULT_MESSAGE,
};

const CONFETTI_COLORS = ['#f2c14e', '#2f9e44', '#cf3a2e', '#fff1c9', '#e9b949'];

const hasWebGL = () => {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
  } catch {
    return false;
  }
};

function MusicPlayer({ music }) {
  const { playing, muted, error, time, duration, toggle, toggleMute } = music;
  const status =
    error ||
    (playing
      ? muted
        ? 'Muted — still playing'
        : duration > 0
          ? `Playing · ${formatClock(time)} / ${formatClock(duration)}`
          : 'Playing'
      : 'Paused — press play');

  return (
    <div
      className={`gn-music${playing ? ' is-playing' : ''}${muted ? ' is-muted' : ''}`}
      role="group"
      aria-label="Background music"
    >
      <button
        type="button"
        className="gn-music__play"
        onClick={toggle}
        aria-label={playing ? 'Pause music' : 'Play music'}
        title={playing ? 'Pause music' : 'Play music'}
      >
        {playing ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
      </button>

      <span className="gn-music__meta">
        <span className="gn-music__title" title={`${GENNA_TRACK.title} — ${GENNA_TRACK.artists}`}>
          {GENNA_TRACK.title} <small>· {GENNA_TRACK.shortArtists}</small>
        </span>
        <span className="gn-music__status" role="status">
          {status}
        </span>
      </span>

      <span className="gn-music__bars" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>

      <button
        type="button"
        className="gn-music__mute"
        onClick={toggleMute}
        aria-pressed={muted}
        aria-label={muted ? 'Unmute music' : 'Mute music'}
        title={muted ? 'Unmute music' : 'Mute music'}
      >
        {muted ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
      </button>
    </div>
  );
}

export function GennaGiftPage() {
  const [params] = useSearchParams();
  const personal = readGiftDemoParams(params, DEMO_DEFAULTS);
  const allowMusic = !personal.musicOff;
  const music = useGennaMusic({ enabled: allowMusic });
  const visible = usePageVisibility();
  const reducedMotion = useReducedMotion();
  const rootRef = useRef(null);
  useScrollParallax(rootRef);

  const [name, setName] = useState(personal.name);
  const from = personal.from;
  const themeStyle = personal.accent ? { '--gd-accent': personal.accent } : undefined;

  const [started, setStarted] = useState(false);
  const [gameOpen, setGameOpen] = useState(false);
  const [messageOpen, setMessageOpen] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [openedGifts, setOpenedGifts] = useState([]);
  const [collected, setCollected] = useState([]);
  const [toast, setToast] = useState(null);
  const [greetingIndex, setGreetingIndex] = useState(0);
  const [sfxMuted, setSfxMuted] = useState(false);

  const [webgl] = useState(() => (typeof document === 'undefined' ? true : hasWebGL()));
  const [quality] = useState(() => {
    if (typeof window === 'undefined') return 'high';
    const cores = navigator.hardwareConcurrency || 4;
    return window.innerWidth < 820 || cores <= 4 ? 'low' : 'high';
  });

  const toastTimerRef = useRef(null);
  const celebrateTimerRef = useRef(null);
  const completedRef = useRef(false);

  const canonical = clientEnv.siteUrl ? `${clientEnv.siteUrl}${PATH}` : PATH;

  usePageMeta({
    title: 'Digital Genna Gift — Interactive Ethiopian Christmas Demo',
    description:
      'Step into an interactive Ethiopian Genna village: a glowing ensete tree, tukul houses, a chibo bonfire, the traditional Genna stick game, hidden gifts, festive music and warm Amharic and English greetings.',
    canonicalPath: PATH,
    image: COVER,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Digital Services', path: '/services' },
      { name: 'Personalized Digital Gifts', path: '/services/digital-gifts' },
      { name: 'Genna demo', path: PATH },
    ],
    structuredData: {
      '@type': 'CreativeWork',
      name: 'Digital Genna Gift demo',
      description:
        'An interactive Ethiopian Genna (Christmas) village and stick game experience by FUTURE XY.',
      genre: 'Digital gift',
      url: canonical,
      image: clientEnv.siteUrl ? `${clientEnv.siteUrl}${COVER}` : COVER,
    },
  });

  const showToast = useCallback((next) => {
    setToast(next);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4600);
  }, []);

  /* Start on the top of the experience, pause timers and close audio on exit. */
  useEffect(() => {
    window.scrollTo(0, 0);
    return () => {
      window.clearTimeout(toastTimerRef.current);
      window.clearTimeout(celebrateTimerRef.current);
      disposeGennaSfx();
    };
  }, []);

  useEffect(() => {
    setGennaSfxMuted(sfxMuted);
  }, [sfxMuted]);

  /* Rotate the Amharic and English greetings while the village is in view. */
  useEffect(() => {
    if (!started || !visible || reducedMotion) return undefined;
    const timer = window.setInterval(() => {
      setGreetingIndex((index) => (index + 1) % GENNA_GREETINGS.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [started, visible, reducedMotion]);

  const beginCelebration = () => {
    setStarted(true);
    playGennaSfx('start');
    if (allowMusic) music.play();
  };

  const openGift = useCallback(
    (id) => {
      setOpenedGifts((list) => {
        if (list.includes(id)) return list;
        const gift = GENNA_GIFTS.find((item) => item.id === id);
        if (gift) {
          playGennaSfx('gift');
          showToast({ am: gift.am, title: gift.heading, text: gift.text });
        }
        return [...list, id];
      });
    },
    [showToast],
  );

  const collectTreasure = useCallback(
    (id) => {
      setCollected((list) => {
        if (list.includes(id)) return list;
        const treasure = GENNA_TREASURES.find((item) => item.id === id);
        if (treasure) {
          playGennaSfx('treasure');
          showToast({
            am: treasure.am,
            title: `Treasure found: ${treasure.name}`,
            text: treasure.text,
          });
        }
        return [...list, id];
      });
    },
    [showToast],
  );

  /* Opening every gift and finding every treasure earns the village celebration. */
  useEffect(() => {
    if (completedRef.current) return;
    if (openedGifts.length < GENNA_GIFTS.length || collected.length < GENNA_TREASURES.length) return;
    completedRef.current = true;
    setCelebrating(true);
    playGennaSfx('win');
    showToast({
      am: 'መልካም ገና',
      title: 'You explored the whole village!',
      text: 'Every gift is open and every treasure is found. Enjoy the Genna feast.',
    });
    window.clearTimeout(celebrateTimerRef.current);
    celebrateTimerRef.current = window.setTimeout(() => setCelebrating(false), 7000);
  }, [openedGifts, collected, showToast]);

  const handleGameCelebrate = useCallback(() => {
    setCelebrating(true);
      showToast({
        am: 'መልካም ገና',
        title: 'You won the Genna match!',
        text: 'The bonfire burns brighter. The whole village is dancing for you.',
      });
      window.clearTimeout(celebrateTimerRef.current);
      celebrateTimerRef.current = window.setTimeout(() => setCelebrating(false), 7500);
    },
    [showToast],
  );

  const activeGreeting = GENNA_GREETINGS[greetingIndex] ?? GENNA_GREETINGS[0];
  const photo = personal.photos?.[0] ?? { src: COVER, alt: 'Ethiopian Genna village at night with tukul houses and a glowing tree' };

  return (
    <div
      ref={rootRef}
      className={`gift-demo gift-demo--genna${started ? ' is-lit' : ''}${visible ? '' : ' is-paused'}${celebrating ? ' is-celebrating' : ''}`}
      data-theme={personal.theme || undefined}
      data-accent={personal.accent || undefined}
      style={themeStyle}
    >
      <header className="gn-bar">
        <Link className="gn-bar__back" to="/services/digital-gifts">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Digital Gifts</span>
        </Link>
        <div className="gn-bar__right">
          <span className="gn-bar__tag">Live demo · Genna</span>
          {allowMusic ? <MusicPlayer music={music} /> : <span className="gn-bar__off">Music off</span>}
        </div>
      </header>

      <main className="gn-stage" id="genna-village">
        <div className="gn-sky" aria-hidden="true">
          <span className="gn-sky__glow" />
          <span className="gn-sky__stars gn-sky__stars--a" />
          <span className="gn-sky__stars gn-sky__stars--b" />
          <span className="gn-sky__moon" />
          <span className="gn-sky__hills gn-sky__hills--far" />
          <span className="gn-sky__hills gn-sky__hills--near" />
        </div>

        <div className="gn-scene">
          {webgl ? (
            <Suspense
              fallback={
                <div className="gn-loading" role="status">
                  Building the village…
                </div>
              }
            >
              <GennaVillage
                started={started}
                celebrating={celebrating}
                openedGifts={openedGifts}
                collected={collected}
                onGiftOpen={openGift}
                onCollect={collectTreasure}
                quality={quality}
                active={visible && !gameOpen}
                reducedMotion={reducedMotion}
              />
            </Suspense>
          ) : (
            <div className="gn-fallback">
              <span className="gn-fallback__moon" aria-hidden="true" />
              <span className="gn-fallback__hut gn-fallback__hut--1" aria-hidden="true" />
              <span className="gn-fallback__hut gn-fallback__hut--2" aria-hidden="true" />
              <span className="gn-fallback__hut gn-fallback__hut--3" aria-hidden="true" />
              <p>3D is not supported on this device. The Genna game and greeting still work.</p>
            </div>
          )}
        </div>

        {started ? (
          <>
            <div className="gn-hud">
              <p className="gn-hud__greet">
                <span className="gn-am" lang="am">
                  መልካም ገና
                </span>
                <span className="gn-hud__greet-en">Melkam Genna, {name}!</span>
              </p>
              <p className="gn-hud__hint">
                Tap a gift box, a glowing treasure, or play the Genna game.
              </p>
              <div className="gn-hud__chips">
                <span className="gn-chip">
                  <Gift size={13} aria-hidden="true" /> Gifts {openedGifts.length}/{GENNA_GIFTS.length}
                </span>
                <span className="gn-chip">
                  <Sparkles size={13} aria-hidden="true" /> Treasures {collected.length}/
                  {GENNA_TREASURES.length}
                </span>
              </div>
            </div>

            <nav className="gn-dock" aria-label="Genna activities">
              <button
                type="button"
                className="gn-dock__btn gn-dock__btn--play"
                onClick={() => setGameOpen(true)}
              >
                <Gamepad2 size={17} aria-hidden="true" />
                <span>Play Genna</span>
              </button>
              <button type="button" className="gn-dock__btn" onClick={() => setMessageOpen(true)}>
                <Mail size={16} aria-hidden="true" />
                <span>Read the greeting</span>
              </button>
            </nav>
          </>
        ) : null}

        {toast ? (
          <div className="gn-toast" role="status" key={toast.title}>
            <span className="gn-toast__am gn-am" lang="am">
              {toast.am}
            </span>
            <strong className="gn-toast__title">{toast.title}</strong>
            <span className="gn-toast__text">{toast.text}</span>
          </div>
        ) : null}

        {!started ? (
          <section className="gn-intro" aria-labelledby="gn-intro-title">
            <div className="gn-intro__card">
              <span className="gn-kicker">FUTURE XY · Ethiopian Genna experience</span>
              <p className="gn-intro__am gn-am" lang="am">
                መልካም ገና
              </p>
              <h1 className="gn-intro__title" id="gn-intro-title">
                Enter an Ethiopian Genna village
              </h1>
              <p className="gn-intro__lead">
                A celebration for {name}: a glowing ensete tree, tukul houses, a chibo bonfire, the
                Genna stick game and small gifts hidden around the village. Melkam Genna — Merry
                Christmas.
              </p>

              <ul className="gn-intro__how">
                <li>
                  <span className="gn-intro__how-icon" aria-hidden="true">
                    <Gamepad2 size={18} />
                  </span>
                  <div>
                    <strong>Play Genna</strong>
                    <p>Strike the wooden rur into the rivals&apos; goal. Three levels.</p>
                  </div>
                </li>
                <li>
                  <span className="gn-intro__how-icon" aria-hidden="true">
                    <Gift size={18} />
                  </span>
                  <div>
                    <strong>Open the gifts</strong>
                    <p>Three gift boxes hold Amharic and English Genna wishes.</p>
                  </div>
                </li>
                <li>
                  <span className="gn-intro__how-icon" aria-hidden="true">
                    <Sparkles size={18} />
                  </span>
                  <div>
                    <strong>Find the treasures</strong>
                    <p>Four glowing items tell the story of the Genna feast.</p>
                  </div>
                </li>
              </ul>

              <button type="button" className="gn-start" onClick={beginCelebration}>
                <Sparkles size={18} aria-hidden="true" />
                <span>Start Celebration</span>
              </button>

              <p className="gn-intro__note">
                {allowMusic
                  ? `Music starts only when you press Start: “${GENNA_TRACK.title}” by ${GENNA_TRACK.shortArtists}. Pause or mute it at any time.`
                  : 'Music is turned off for this link.'}
              </p>

              <div className="gn-intro__links">
                <Link className="gn-intro__exit" to="/services/digital-gifts">
                  <ArrowLeft size={14} aria-hidden="true" />
                  Exit to Digital Gifts
                </Link>
                <span>Works on phone and desktop</span>
              </div>

              <ul className="gn-intro__facts" aria-label="About Genna">
                {GENNA_FACTS.map((fact) => (
                  <li key={fact.title}>
                    <strong>{fact.title}</strong>
                    <span>{fact.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}
      </main>

      <section className="gn-closing" aria-labelledby="gn-closing-title">
        <span className="gn-kicker">A Genna gift of your own</span>
        <p
          key={greetingIndex}
          className={`gn-closing__am gn-am${reducedMotion ? '' : ' is-swap'}`}
          lang="am"
        >
          {activeGreeting.am}
        </p>
        <p className="gn-closing__en">
          {activeGreeting.translit} — {activeGreeting.en}
        </p>
        <h2 className="gn-closing__title" id="gn-closing-title">
          Send a Genna village to someone you love.
        </h2>
        <p className="gn-closing__text">
          This is the live demo. A real gift carries your own greeting, your family photos, your
          colours and the name on the screen.
        </p>

        <div className="gn-closing__actions">
          <a className="gn-cta" href="/services/digital-gifts?demo=genna#order">
            Customize this gift
          </a>
          <button type="button" className="gn-btn-ghost" onClick={() => setMessageOpen(true)}>
            <Mail size={15} aria-hidden="true" />
            Read the Genna greeting
          </button>
          <Link className="gn-btn-ghost" to="/services/digital-gifts">
            <ArrowLeft size={15} aria-hidden="true" />
            All gift demos
          </Link>
        </div>

        <label className="gn-personalize">
          Preview as
          <input
            type="text"
            value={name}
            maxLength={40}
            onChange={(event) => setName(cleanGiftText(event.target.value, ''))}
            aria-label="Preview the gift with a recipient name"
            placeholder="Recipient name"
          />
        </label>

        <p className="gn-credit">Music: “{GENNA_TRACK.title}” by {GENNA_TRACK.artists}.</p>
      </section>

      <GiftMessageModal
        open={messageOpen}
        tone="christmas"
        eyebrow="A Genna greeting"
        title={`Melkam Genna, ${name}!`}
        paragraphs={personal.paragraphs}
        photo={photo}
        accent={personal.accent}
        signature={`— ${from}`}
        closeLabel="Back to the village"
        onClose={() => setMessageOpen(false)}
      />

      <GennaGame
        open={gameOpen}
        onClose={() => setGameOpen(false)}
        onCelebrate={handleGameCelebrate}
        sfxMuted={sfxMuted}
        onToggleSfx={() => setSfxMuted((value) => !value)}
      />

      <Confetti active={celebrating} count={56} colors={CONFETTI_COLORS} />
    </div>
  );
}
