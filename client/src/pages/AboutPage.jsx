import { Link } from 'react-router-dom';
import { ContactIconLinks, TECH_STACK } from '@futurexy/shared';
import { usePageMeta } from '../hooks/usePageMeta.js';

const PRINCIPLES = [
  {
    title: 'Clarity before decoration',
    text: 'Structure, hierarchy and copy come first. Visual polish follows a layout that already makes sense.',
  },
  {
    title: 'Built to be maintained',
    text: 'Readable code, documented decisions and content the team can edit without calling a developer.',
  },
  {
    title: 'Measured, not guessed',
    text: 'Analytics and conversion tracking are set up at launch so every later decision has evidence behind it.',
  },
];

export function AboutPage() {
  usePageMeta({
    title: 'About',
    description:
      'FUTURE XY is a digital services studio building websites, search visibility, advertising and automation for growing businesses.',
    pageType: 'AboutPage',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'About', path: '/about' },
    ],
  });

  return (
    <>
      <header className="page-head">
        <div className="container">
          <span className="eyebrow">About FUTURE XY</span>
          <h1 className="page-head__title">A small studio with an engineering mindset</h1>
          <p className="page-head__lead">
            We work with businesses that have outgrown a template site and need a digital presence
            that supports how they actually sell. Design, development and growth are handled by the
            same team, so nothing is lost between handoffs.
          </p>
        </div>
      </header>

      <section className="section">
        <div className="container">
          <div className="grid grid--3">
            {PRINCIPLES.map((item) => (
              <article className="ui-card" key={item.title} style={{ padding: 24 }}>
                <h2 style={{ fontSize: '1.0625rem' }}>{item.title}</h2>
                <p className="muted" style={{ marginTop: 10, fontSize: '0.875rem' }}>
                  {item.text}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--bordered">
        <div className="container">
          <div className="section__head">
            <div>
              <span className="eyebrow">Approach</span>
              <h2 className="section__title">How a project actually runs</h2>
            </div>
          </div>

          <div className="prose" style={{ maxWidth: '68ch', color: 'var(--color-text-secondary)' }}>
            <p>
              Every project starts with a short discovery: what the business sells, who it sells to,
              and what the current site fails to do. That becomes a written scope with pages, features
              and a timeline — no surprises later.
            </p>
            <p>
              Work happens in reviewable stages. You see a staging link early, comment on real pages
              instead of mockups, and nothing is billed beyond the agreed scope without a conversation.
            </p>
            <h2>Technology</h2>
            <p>
              The stack is deliberately conservative: React on the front end, Node and MongoDB behind
              it, static assets and CDN caching in front. It is fast, well documented and easy for
              another developer to pick up.
            </p>
          </div>

          <div className="grid grid--2" style={{ marginTop: 32 }}>
            {TECH_STACK.map((group) => (
              <div key={group.group}>
                <h3 style={{ fontSize: '0.8125rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-text-dim)' }}>
                  {group.group}
                </h3>
                <p className="muted" style={{ marginTop: 8, fontSize: '0.875rem' }}>
                  {group.items.join(' · ')}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <div className="contact-strip">
            <div>
              <h2 className="contact-strip__title">Reach FUTURE XY directly</h2>
              <p className="contact-strip__text">
                Customer support runs on Telegram and WhatsApp. The Telegram group and channel are
                for announcements and community updates.
              </p>
            </div>
            <div className="contact-strip__actions">
              <ContactIconLinks className="contact-strip__icons" />
            </div>
          </div>
        </div>
      </section>

    </>
  );
}
