import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAmbientMusic } from '../../components/gifts/useAmbientMusic.js';
import { Confetti, FloatingHearts, Glow } from '../../components/gifts/effects.jsx';
import { DemoChrome } from '../../components/gifts/DemoChrome.jsx';
import { GiftMessageModal } from '../../components/gifts/GiftMessageModal.jsx';
import { PhotoGallery } from '../../components/gifts/PhotoGallery.jsx';
import { readGiftDemoParams, splitMessage } from '../../components/gifts/giftPersonalization.js';
import {
  BloomBurst,
  Flower,
  FlowerCluster,
  FlowerFrame,
  HeartFlowers,
  PetalRain,
} from '../../components/gifts/flowers.jsx';
import { usePageVisibility, useScrollParallax } from '../../components/gifts/useSceneMotion.js';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import { clientEnv } from '../../config/env.js';

const PATH = '/services/digital-gifts/romantic';
const COVER = '/gifts/romantic-cover.webp';

const memories = [
  {
    src: '/gifts/romantic-memory-1.webp',
    alt: 'Couple holding hands in warm sunset light on a quiet hill',
    caption: 'The evening we stayed too long.',
  },
  {
    src: '/gifts/romantic-memory-2.webp',
    alt: 'Candlelit table with two glasses and blush roses in a warm dark room',
    caption: 'That table by the window.',
  },
  {
    src: COVER,
    alt: 'Blush roses, an open love letter with a wax seal and falling petals on silk',
    caption: 'The letter I kept rewriting.',
  },
];

const DEFAULT_MESSAGE = `I have started this letter more times than I will admit. There is no tidy way to say that the ordinary days are better with you in them.

I like the way you laugh before the joke lands. I like that we can sit in silence without it becoming strange. I like that you tell me the truth, even when it is not the easy answer.

So here it is, in plain words, without a crowd and without a countdown.`;

const DEMO_DEFAULTS = {
  name: 'Sarah',
  from: 'Someone who adores you',
  message: DEFAULT_MESSAGE,
};

const heroRoses = [
  { left: '8%', top: '30%', size: 150, kind: 'rose', tone: 'rose', delay: 0.15, rotate: -12 },
  { left: '48%', top: '10%', size: 96, kind: 'rose', tone: 'blush', delay: 0.3, rotate: 18 },
  { left: '62%', top: '46%', size: 118, kind: 'rose', tone: 'rose', delay: 0.42, rotate: -6 },
  { left: '24%', top: '62%', size: 62, kind: 'blossom', tone: 'blush', delay: 0.55, rotate: 0 },
  { left: '74%', top: '12%', size: 54, kind: 'blossom', tone: 'rose', delay: 0.66, rotate: 24 },
  { left: '4%', top: '8%', size: 44, kind: 'daisy', tone: 'daisy', delay: 0.78, rotate: -20 },
  { left: '82%', top: '72%', size: 46, kind: 'daisy', tone: 'daisy', delay: 0.88, rotate: 14 },
];

const questionFlowers = [
  { left: '2%', top: '10%', size: 40, kind: 'rose', tone: 'blush', delay: 0.1, rotate: -14 },
  { left: '90%', top: '6%', size: 46, kind: 'rose', tone: 'rose', delay: 0.2, rotate: 16 },
  { left: '2%', top: '84%', size: 44, kind: 'blossom', tone: 'blush', delay: 0.3, rotate: 10 },
  { left: '88%', top: '82%', size: 36, kind: 'daisy', tone: 'daisy', delay: 0.4, rotate: -18 },
];

const yesRoses = [
  { left: '2%', top: '6%', size: 58, kind: 'rose', tone: 'rose', delay: 0.1, rotate: -14 },
  { left: '88%', top: '4%', size: 50, kind: 'rose', tone: 'blush', delay: 0.2, rotate: 16 },
  { left: '1%', top: '80%', size: 48, kind: 'blossom', tone: 'blush', delay: 0.3, rotate: 10 },
  { left: '89%', top: '80%', size: 56, kind: 'rose', tone: 'rose', delay: 0.4, rotate: -12 },
  { left: '45%', top: '-5%', size: 44, kind: 'blossom', tone: 'rose', delay: 0.5, rotate: 0 },
];

const clean = (value, fallback) => {
  const text = String(value ?? '').replace(/[<>]/g, '').trim().slice(0, 40);
  return text || fallback;
};

export function RomanticGiftPage() {
  const [params] = useSearchParams();
  const personal = readGiftDemoParams(params, DEMO_DEFAULTS);
  const music = useAmbientMusic('romantic');
  const visible = usePageVisibility();
  const rootRef = useRef(null);
  useScrollParallax(rootRef);

  const [name, setName] = useState(personal.name);
  const from = personal.from;
  const photos = personal.photos ?? memories;
  const themeStyle = personal.accent ? { '--gd-accent': personal.accent } : undefined;
  const questionText = personal.question || 'Will you be my girlfriend?';
  const yesParagraphs = personal.yesMessage
    ? splitMessage(personal.yesMessage)
    : [
        `You just made me the happiest person, ${name}. I promise to spend the next while making sure you never regret it — starting with dinner, and then whatever you want after that.`,
      ];
  const [opened, setOpened] = useState(false);
  const [stage, setStage] = useState('cover');
  const [answer, setAnswer] = useState(null);
  const [messageOpen, setMessageOpen] = useState(false);

  const letterRef = useRef(null);
  const questionRef = useRef(null);
  const timerRef = useRef(null);

  const canonical = clientEnv.siteUrl ? `${clientEnv.siteUrl}${PATH}` : PATH;

  usePageMeta({
    title: 'Romantic Gift & Girlfriend Proposal — Live Demo',
    description:
      'Open a live romantic gift: blooming roses, drifting petals, an animated envelope, a personal love letter, photo memories and a gentle proposal question.',
    canonicalPath: PATH,
    image: COVER,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Digital Services', path: '/services' },
      { name: 'Personalized Digital Gifts', path: '/services/digital-gifts' },
      { name: 'Romantic demo', path: PATH },
    ],
    structuredData: {
      '@type': 'CreativeWork',
      name: 'Romantic gift and proposal demo',
      description: 'An interactive romantic gift and proposal experience by FUTURE XY.',
      genre: 'Digital gift',
      url: canonical,
      image: clientEnv.siteUrl ? `${clientEnv.siteUrl}${COVER}` : COVER,
    },
  });

  const scrollTo = (target) => {
    if (!target) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  useEffect(() => {
    if (stage === 'letter') scrollTo(letterRef.current);
    else if (stage === 'question') scrollTo(questionRef.current);
  }, [stage]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  // The envelope opens in the hero, then the letter card appears over the scene.
  const openLetter = () => {
    music.effect('open');
    if (opened) {
      setMessageOpen(true);
      return;
    }
    setOpened(true);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setMessageOpen(true), 900);
  };

  const closeMessage = () => {
    setMessageOpen(false);
    if (stage === 'cover') setStage('letter');
  };

  const openQuestion = () => {
    setAnswer(null);
    setStage('question');
    music.effect('open');
  };

  const sayYes = () => {
    setAnswer('yes');
    music.effect('celebrate');
  };

  const sayNo = () => {
    setAnswer('no');
  };

  const closeExperience = () => {
    setAnswer('closed');
  };

  const reopenLetter = () => {
    setAnswer(null);
    setStage('letter');
    scrollTo(letterRef.current);
  };

  return (
    <div
      ref={rootRef}
      className={`gift-demo gift-demo--romantic${visible ? '' : ' is-paused'}`}
      data-theme={personal.theme || undefined}
      data-accent={personal.accent || undefined}
      style={themeStyle}
    >
      <DemoChrome demo={{ slug: 'romantic' }} music={music} tone="romantic" allowMusic={!personal.musicOff} />

      <div className="rm-light" aria-hidden="true">
        <span className="rm-orb rm-orb--blush" />
        <span className="rm-orb rm-orb--cream" />
        <span className="rm-rays" />
      </div>

      <PetalRain tone="rose" count={16} variant="soft" />
      <PetalRain active={opened} tone="blush" count={10} variant="dense" />
      <FloatingHearts active={opened} count={8} petals />
      <Confetti
        active={answer === 'yes'}
        count={38}
        colors={['#f3c6cf', '#e8a2b0', '#f7e7e4', '#d98b9a', '#f6d365']}
      />

      <header className="rm-hero">
        <div className="rm-hero__copy">
          <span className="rm-kicker enter-up" style={{ '--d': '0.05s' }}>
            For {name} · A private letter
          </span>
          <h1 className="rm-title enter-up" style={{ '--d': '0.16s' }}>
            Someone has created something special for you.
          </h1>
          <p className="rm-lead enter-up" style={{ '--d': '0.28s' }}>
            There is a letter, a few photographs and one question at the end. Take your time. You can
            close this page at any moment.
          </p>

          <div className="rm-actions enter-up" style={{ '--d': '0.4s' }}>
            {!opened ? (
              <button type="button" className="rm-btn rm-btn--glow" onClick={openLetter}>
                Open the Love Letter
              </button>
            ) : (
              <>
                <button type="button" className="rm-btn rm-btn--glow" onClick={openLetter}>
                  Read the letter again
                </button>
                {stage === 'question' ? (
                  <a className="rm-btn rm-btn--ghost" href="#rm-question">
                    Go to the question
                  </a>
                ) : null}
              </>
            )}
          </div>

          <label className="rm-personalize enter-up" style={{ '--d': '0.5s' }}>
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

        <div className="rm-hero__stage enter-scale" style={{ '--d': '0.22s' }}>
          <Glow tone="rose" className="rm-hero__glow" />
          <FlowerCluster flowers={heroRoses} className="rm-hero__roses" />

          <div className={`rm-hero__envelope rm-envelope${opened ? ' is-open' : ''}`}>
            <div className="rm-envelope__inner">
              <div className="rm-envelope__back" aria-hidden="true" />
              <div className="rm-envelope__letter">
                <span className="rm-envelope__tag">To {name}</span>
                <p className="rm-envelope__note">A letter is waiting inside.</p>
              </div>
              <div className="rm-envelope__front" aria-hidden="true" />
              <span className="rm-envelope__name">For {name}</span>
              <Flower size={52} tone="rose" delay={0.25} className="rm-envelope__seal" />
            </div>
          </div>

          <span className="rm-hero__caption">Roses, because words are not always enough.</span>
        </div>
      </header>

      <section
        className={`rm-letter-section${stage === 'cover' ? ' is-waiting' : ' is-active'}`}
        id="rm-letter"
        ref={letterRef}
        aria-label="The love letter"
      >
        {stage !== 'cover' ? (
          <article className="rm-letter-paper gift-reveal">
            <FlowerFrame active tone="blush" />
            <span className="rm-kicker">A letter</span>
            <h2 className="rm-h2" id="rm-letter-title">
              My dearest {name},
            </h2>
            {personal.paragraphs.map((paragraph, index) => (
              <p className="rm-letter__text" key={`${index}-${paragraph.slice(0, 12)}`}>
                {paragraph}
              </p>
            ))}
            <p className="rm-letter__sign">— {from}</p>

            {stage === 'letter' ? (
              <button type="button" className="rm-btn rm-btn--soft" onClick={openQuestion}>
                There is one more thing
              </button>
            ) : null}
          </article>
        ) : null}
      </section>

      {stage === 'question' ? (
        <section className="rm-question-section is-active" ref={questionRef} aria-label="The question">
          <div className={`rm-question${answer === 'yes' ? ' is-celebrating' : ''}`}>
            <FlowerCluster
              active={answer !== 'yes' && answer !== 'closed'}
              flowers={questionFlowers}
              className="rm-question__flowers"
            />
            <FlowerCluster active={answer === 'yes'} flowers={yesRoses} className="rm-question__flowers" />
            <BloomBurst active={answer === 'yes'} tone="rose" count={12} />

            {answer === 'yes' ? (
              <div className="rm-yes" role="status">
                <span className="rm-kicker">You said yes</span>
                <h2 className="rm-h2" id="rm-question-title">
                  Thank you, {name}.
                </h2>
                {yesParagraphs.map((paragraph, index) => (
                  <p className="rm-text" key={`${index}-${paragraph.slice(0, 12)}`}>
                    {paragraph}
                  </p>
                ))}
                <div className="rm-heart">
                  <HeartFlowers tone="rose" count={26} />
                </div>
                <p className="rm-letter__sign">— {from}</p>
                <div className="rm-actions rm-actions--center">
                  <a className="rm-btn" href="/services/digital-gifts?demo=romantic#order">
                    Build a real proposal
                  </a>
                  <button type="button" className="rm-btn rm-btn--ghost" onClick={() => setAnswer(null)}>
                    Replay the question
                  </button>
                </div>
              </div>
            ) : answer === 'closed' ? (
              <div className="rm-farewell" role="status">
                <span className="rm-kicker">With care</span>
                <h2 className="rm-h2" id="rm-question-title">
                  Take care, {name}.
                </h2>
                <p className="rm-text">
                  Thank you for reading the letter. It will stay here whenever you want to come back
                  to it.
                </p>
                <p className="rm-letter__sign">— {from}</p>
                <div className="rm-actions rm-actions--center">
                  <button type="button" className="rm-btn rm-btn--glow" onClick={reopenLetter}>
                    Read the letter again
                  </button>
                  <a className="rm-btn rm-btn--ghost" href="/services/digital-gifts">
                    Close
                  </a>
                </div>
              </div>
            ) : (
              <>
                <span className="rm-kicker">A question</span>
                <h2 className="rm-h2" id="rm-question-title">
                  {questionText}
                </h2>
                <p className="rm-text">
                  There is no right answer you owe me. Both buttons below work, and both are honest.
                </p>

                <div className="rm-actions rm-actions--center">
                  <button type="button" className="rm-btn rm-btn--glow" onClick={sayYes}>
                    Yes
                  </button>
                  <button type="button" className="rm-btn rm-btn--ghost" onClick={sayNo}>
                    No
                  </button>
                </div>

                {answer === 'no' ? (
                  <>
                    <p className="rm-note" role="status">
                      That is completely okay, {name}. Thank you for reading all of it. Take your
                      time, and know that nothing changes about how much you matter. You can close
                      this experience, or stay and read the letter again.
                    </p>
                    <div className="rm-actions rm-actions--center">
                      <button type="button" className="rm-btn rm-btn--soft" onClick={closeExperience}>
                        Close this experience
                      </button>
                    </div>
                  </>
                ) : null}
              </>
            )}
          </div>
        </section>
      ) : null}

      {stage !== 'cover' ? (
        <div className="rm-gallery-wrap gift-reveal" id="rm-gallery">
          <PhotoGallery photos={photos} title="The moments I kept" tone="romantic" />
        </div>
      ) : null}

      <section className="rm-closing" aria-labelledby="rm-closing-title">
        <div className="rm-divider" aria-hidden="true">
          <Flower size={28} kind="blossom" tone="blush" delay={0.1} />
          <Flower size={38} tone="rose" delay={0.2} />
          <Flower size={28} kind="blossom" tone="blush" delay={0.3} />
        </div>
        <h2 className="rm-h2" id="rm-closing-title">
          Some things deserve more than a message.
        </h2>
        <p className="rm-text">
          This is the demo. A real gift carries your own letter, your photographs and the moment you
          choose to share it.
        </p>
        <div className="rm-actions rm-actions--center">
          <a className="rm-btn" href="/services/digital-gifts?demo=romantic#order">
            Customize this gift
          </a>
          <a className="rm-btn rm-btn--ghost" href="/services/digital-gifts">
            See all gift demos
          </a>
        </div>
      </section>

      <GiftMessageModal
        open={messageOpen}
        tone="romantic"
        eyebrow="A letter for you"
        title={`My dearest ${name},`}
        paragraphs={personal.paragraphs}
        photo={photos[0] ?? null}
        accent={personal.accent}
        signature={`— ${from}`}
        closeLabel="Keep reading"
        onClose={closeMessage}
      />
    </div>
  );
}
