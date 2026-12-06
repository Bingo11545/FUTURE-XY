import { useState } from 'react';
import { SupportButtons } from '@futurexy/shared';
import { services, serviceCategories } from '../data/services.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { ServiceCard } from '../components/cards/ServiceCard.jsx';
import { Reveal } from '../components/fx/Reveal.jsx';

export function ServicesPage() {
  usePageMeta({
    title: 'Digital Services',
    description:
      'Web development, maintenance, PWAs, mobile apps, Chrome extensions, Electron desktop applications, SEO, digital marketing, Google Business Profile, Google Ads, Telegram bots and social media boosts from FUTURE XY.',
    keywords: [
      'FUTURE XY digital services',
      'website development',
      'SEO',
      'local SEO',
      'GEO',
      'PWA development',
      'digital marketing',
      'Telegram bots',
    ],
    pageType: 'CollectionPage',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Digital Services', path: '/services' },
    ],
  });

  const [category, setCategory] = useState('All');

  const visible =
    category === 'All' ? services : services.filter((service) => service.category === category);

  return (
    <>
      <header className="page-head">
        <div className="container">
          <span className="eyebrow">Division A · Digital services</span>
          <h1 className="page-head__title">Capabilities that cover the whole digital surface</h1>
          <p className="page-head__lead">
            Each engagement starts with the question the business needs answered. The service is the
            means, not the goal.
          </p>
          <div className="page-head__actions">
            <SupportButtons size="sm" />
          </div>
        </div>
      </header>

      <section className="section">
        <div className="container">
          <div className="filters-row">
            {serviceCategories.map((item) => (
              <button
                key={item}
                type="button"
                className="ui-pagination__btn"
                aria-current={item === category ? 'page' : undefined}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
            <span className="form-note" style={{ marginLeft: 'auto', alignSelf: 'center' }}>
              {visible.length} services
            </span>
          </div>

          <Reveal className="grid grid--3">
            {visible.map((service) => (
              <ServiceCard key={service.slug} service={service} detailed />
            ))}
          </Reveal>
        </div>
      </section>
    </>
  );
}
