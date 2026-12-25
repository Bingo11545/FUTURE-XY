import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDown, Check, Sparkles } from 'lucide-react';
import { GIFT_SERVICES, formatBirr } from '@futurexy/shared';
import { giftDemos, giftsFaqs, giftsHowItWorks, giftsSeo } from '../data/gifts.js';
import { clientEnv } from '../config/env.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { faqPageNode, serviceNode } from '../seo/structuredData.js';
import { GiftOrderForm } from '../components/gifts/GiftOrderForm.jsx';

const PATH = '/services/digital-gifts';
const HERO_IMAGE = '/gifts/birthday-cover.webp';

const packages = [
  {
    name: 'Classic',
    price: GIFT_SERVICES[0].packages[0].price,
    summary: 'A personal gift page with your message and photos.',
    features: ['Personalised opening', 'Your message', 'Photo gallery', 'Music control', 'Shareable link'],
  },
  {
    name: 'Premium',
    price: GIFT_SERVICES[0].packages[1].price,
    summary: 'The full animated experience with a surprise reveal.',
    features: [
      'Everything in Classic',
      'Full animation sequence',
      'Gift or envelope reveal',
      'Six photos',
      'Preview before delivery',
    ],
    highlight: true,
  },
  {
    name: 'Signature',
    price: GIFT_SERVICES[0].packages[2].price,
    summary: 'Our fastest build with a longer personal sequence.',
    features: [
      'Everything in Premium',
      'Priority two-day build',
      'Extended message sequence',
      'Private shareable link',
      'Final review call',
    ],
  },
];

export function GiftsLandingPage() {
  const [params] = useSearchParams();
  const requestedDemo = params.get('demo');
  const defaultGiftSlug =
    giftDemos.find((demo) => demo.slug === requestedDemo)?.serviceSlug ?? GIFT_SERVICES[0].slug;

  const canonical = clientEnv.siteUrl ? `${clientEnv.siteUrl}${PATH}` : PATH;

  // The CTA links to /services/digital-gifts#demos. On this page it scrolls
  // smoothly; from another page the hash moves the visitor straight to #demos.
  useEffect(() => {
    if (typeof window === 'undefined' || window.location.hash !== '#demos') return undefined;
    const frame = window.requestAnimationFrame(() => {
      const target = document.getElementById('demos');
      if (!target) return;
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const scrollToDemos = (event) => {
    const target = document.getElementById('demos');
    if (!target) return;
    event.preventDefault();
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    window.history.replaceState(null, '', `${PATH}#demos`);
  };

  usePageMeta({
    title: giftsSeo.title,
    description: giftsSeo.description,
    keywords: giftsSeo.keywords,
    canonicalPath: PATH,
    image: HERO_IMAGE,
    pageType: 'CollectionPage',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Digital Services', path: '/services' },
      { name: 'Personalized Digital Gifts', path: PATH },
    ],
    structuredData: [
      serviceNode(
        clientEnv.siteUrl,
        {
          title: 'Personalized Digital Gifts',
          h1: 'Personalized Digital Gifts',
          category: 'Personalized Digital Gifts',
          intro: [giftsSeo.description],
          seoDescription: giftsSeo.description,
          seoTitle: giftsSeo.title,
          deliverables: giftDemos.map((demo) => ({ title: demo.title })),
        },
        canonical,
      ),
      faqPageNode(canonical, giftsFaqs),
    ],
  });

  return (
    <div className="gifts-page">
      <header className="gifts-hero">
        <div className="container gifts-hero__inner">
          <div className="gifts-hero__copy">
            <span className="eyebrow">New service · Personalized Digital Gifts</span>
            <h1 className="gifts-hero__title">Turn Your Feelings Into Digital Memories.</h1>
            <p className="gifts-hero__lead">
              A gift that opens from a link: their name on the screen, your words, your photos and
              music. Birthday, Christmas, Genna and romantic experiences, built for one person and
              kept private.
            </p>
            <div className="gifts-hero__actions">
              <Link className="gifts-cta" to={`${PATH}#demos`} onClick={scrollToDemos}>
                <span className="gifts-cta__shine" aria-hidden="true" />
                <span className="gifts-cta__label">Explore the Live Demos</span>
                <span className="gifts-cta__arrow" aria-hidden="true">
                  <ArrowDown size={17} aria-hidden="true" />
                </span>
              </Link>
              <a className="ui-btn ui-btn--secondary" href="#order">
                Customize your gift
              </a>
            </div>
            <p className="form-note">From {formatBirr(packages[0].price)} · Preview before delivery</p>
          </div>

          <div className="gifts-hero__media">
            <img
              src={HERO_IMAGE}
              alt="Birthday cake with pink candles, pastel balloons and gold confetti"
              width="1000"
              height="750"
              fetchPriority="high"
              decoding="async"
            />
            <div className="gifts-hero__badge">
              <Sparkles size={15} aria-hidden="true" />
              Live demos you can open now
            </div>
          </div>
        </div>
      </header>

      <section className="section" id="demos" aria-labelledby="gifts-demos-title">
        <div className="container">
          <div className="section__head">
            <div>
              <span className="eyebrow">Four experiences</span>
              <h2 className="section__title" id="gifts-demos-title">
                Open a real gift before you order
              </h2>
            </div>
            <p className="muted gifts-section-note">
              Each demo is the live experience, not a screenshot. Names, photos and music show how a
              finished gift feels.
            </p>
          </div>

          <div className="gifts-cards">
            {giftDemos.map((demo) => {
              const service = GIFT_SERVICES.find((item) => item.slug === demo.serviceSlug);
              const from = Math.min(...service.packages.map((item) => item.price));

              return (
                <article className="gift-card" key={demo.slug}>
                  <div className="gift-card__media">
                    <img
                      src={demo.image}
                      alt={demo.imageAlt}
                      width="1000"
                      height="750"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <div className="gift-card__body">
                    <span className="gift-card__tag">{demo.label}</span>
                    <h3 className="gift-card__title">{service.title}</h3>
                    <p className="gift-card__text">{demo.summary}</p>
                    <ul className="gift-card__list">
                      <li>{demo.themeLabel}</li>
                      <li>From {formatBirr(from)}</li>
                      <li>Music, photos and animation</li>
                    </ul>
                    <div className="gift-card__actions">
                      <Link className="ui-btn ui-btn--primary ui-btn--sm" to={demo.route}>
                        Live demo
                      </Link>
                      <Link
                        className="ui-btn ui-btn--secondary ui-btn--sm"
                        to={`/services/${service.slug}`}
                      >
                        Customize your gift
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section section--bordered" id="pricing" aria-labelledby="gifts-pricing-title">
        <div className="container">
          <div className="section__head">
            <div>
              <span className="eyebrow">Pricing</span>
              <h2 className="section__title" id="gifts-pricing-title">
                One price list for all four gifts
              </h2>
            </div>
            <p className="muted gifts-section-note">
              Prices are in Ethiopian Birr. The package and delivery date are confirmed in writing
              before any work starts.
            </p>
          </div>

          <div className="gifts-pricing">
            {packages.map((tier) => (
              <article
                className={`gift-tier${tier.highlight ? ' gift-tier--highlight' : ''}`}
                key={tier.name}
              >
                {tier.highlight ? <span className="gift-tier__flag">Most chosen</span> : null}
                <h3 className="gift-tier__name">{tier.name}</h3>
                <p className="gift-tier__price">{formatBirr(tier.price)}</p>
                <p className="gift-tier__summary">{tier.summary}</p>
                <ul className="gift-tier__list">
                  {tier.features.map((feature) => (
                    <li key={feature}>
                      <Check size={14} aria-hidden="true" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <a className="ui-btn ui-btn--secondary ui-btn--block" href="#order">
                  Choose {tier.name}
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="gifts-how-title">
        <div className="container">
          <div className="section__head">
            <div>
              <span className="eyebrow">How it works</span>
              <h2 className="section__title" id="gifts-how-title">
                From your idea to a link they can open
              </h2>
            </div>
          </div>

          <ol className="gifts-steps">
            {giftsHowItWorks.map((step) => (
              <li className="gifts-step" key={step.step}>
                <span className="gifts-step__number">{step.step}</span>
                <h3 className="gifts-step__title">{step.title}</h3>
                <p className="gifts-step__text">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section section--bordered" aria-labelledby="gifts-faq-title">
        <div className="container gifts-faq">
          <div>
            <span className="eyebrow">Questions</span>
            <h2 className="section__title" id="gifts-faq-title">
              Frequently asked questions
            </h2>
            <p className="muted" style={{ marginTop: 12 }}>
              Still unsure which gift fits? Send a message on WhatsApp and we will help you choose.
            </p>
          </div>

          <div className="gifts-faq__list">
            {giftsFaqs.map((item) => (
              <details className="gifts-faq__item" key={item.question}>
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="order" aria-labelledby="gifts-order-title">
        <div className="container">
          <div className="gifts-order-head">
            <span className="eyebrow">Order</span>
            <h2 className="section__title" id="gifts-order-title">
              Send the details for your gift
            </h2>
            <p className="muted">
              Every field is reviewed by a person. The request is saved as pending in the FUTURE XY
              dashboard, and we reply to confirm the date and the price.
            </p>
          </div>

          <GiftOrderForm defaultGiftSlug={defaultGiftSlug} />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta">
            <div>
              <h2 className="cta__title">Not sure which gift fits the moment?</h2>
              <p className="cta__text">
                Send the name, the date and the feeling you want. We will suggest the right
                experience and the package that covers it.
              </p>
            </div>
            <div className="stack" style={{ gap: 10 }}>
              <Link className="ui-btn ui-btn--primary ui-btn--block" to="/contact">
                Ask FUTURE XY
              </Link>
              <Link className="ui-btn ui-btn--ghost ui-btn--block" to="/services">
                All digital services
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
