import { Link, Navigate, useParams } from 'react-router-dom';
import { Badge, SocialLinks, SupportButtons, formatBirr } from '@futurexy/shared';
import {
  getRelatedServices,
  getServiceByAlias,
  getServiceBySlug,
} from '../data/services.js';
import { clientEnv } from '../config/env.js';
import { faqPageNode, serviceNode } from '../seo/structuredData.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useSiteSettings } from '../app/providers/SettingsProvider.jsx';
import { ServiceCard } from '../components/cards/ServiceCard.jsx';

function ServiceList({ title, items }) {
  return (
    <section aria-labelledby={`${title.replace(/\s+/g, '-').toLowerCase()}-heading`}>
      <h2 id={`${title.replace(/\s+/g, '-').toLowerCase()}-heading`}>{title}</h2>
      <div className="grid grid--2">
        {items.map((item) => (
          <article className="panel-card" key={item.title}>
            <h3 className="panel-card__title">{item.title}</h3>
            <p className="muted" style={{ marginTop: 8 }}>
              {item.text}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function ServiceDetailsPage() {
  const { slug } = useParams();
  const service = getServiceBySlug(slug);
  const aliasService = service ? null : getServiceByAlias(slug);
  const related = getRelatedServices(service?.slug ?? slug, 4);
  const { socialLinks } = useSiteSettings();

  const serviceUrl = service && clientEnv.siteUrl ? `${clientEnv.siteUrl}/services/${service.slug}` : '';

  usePageMeta({
    title: service?.seoTitle ?? 'Service not found',
    description: service?.seoDescription ?? '',
    keywords: service?.keywords,
    noindex: !service,
    breadcrumbs: service
      ? [
          { name: 'Home', path: '/' },
          { name: 'Digital Services', path: '/services' },
          { name: service.title, path: `/services/${service.slug}` },
        ]
      : undefined,
    structuredData: service
      ? [serviceNode(clientEnv.siteUrl, service, serviceUrl), faqPageNode(serviceUrl, service.faqs)]
      : null,
  });

  // Old catalog URLs forward to the canonical service page.
  if (aliasService) {
    return <Navigate to={`/services/${aliasService.slug}`} replace />;
  }

  if (!service) {
    return (
      <section className="section" style={{ minHeight: '50vh', display: 'grid', placeItems: 'center' }}>
        <div className="container" style={{ textAlign: 'center', maxWidth: 480 }}>
          <span className="ui-badge">404</span>
          <h1 style={{ fontSize: 'clamp(1.7rem, 3.6vw, 2.4rem)', marginTop: 14 }}>Service not found</h1>
          <p className="muted" style={{ marginTop: 12 }}>
            This service page does not exist. Browse the full catalog instead.
          </p>
          <div style={{ marginTop: 22 }}>
            <Link className="ui-btn ui-btn--primary" to="/services">
              All services
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const socialOnly = socialLinks.filter(
    (link) => !['telegramContact', 'whatsapp'].includes(link.key),
  );

  return (
    <>
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link to="/services">Digital Services</Link>
          <span aria-hidden="true">/</span>
          <strong>{service.title}</strong>
        </nav>
      </div>

      <header className="page-head">
        <div className="container">
          <div className="row" style={{ gap: 8 }}>
            <Badge tone="accent">{service.category}</Badge>
            {service.available ? <Badge tone="success">Available</Badge> : <Badge>Unavailable</Badge>}
          </div>
          <h1 className="page-head__title">{service.h1 ?? service.title}</h1>
          {service.intro?.map((paragraph) => (
            <p className="page-head__lead" key={paragraph.slice(0, 32)}>
              {paragraph}
            </p>
          ))}
          <div className="page-head__actions">
            {service.demoPath ? (
              <>
                <Link className="ui-btn ui-btn--primary" to={service.demoPath}>
                  Open the live demo
                </Link>
                <Link className="ui-btn ui-btn--secondary" to="/services/digital-gifts#order">
                  Customize your gift
                </Link>
              </>
            ) : null}
            <SupportButtons />
            {socialOnly.length ? <SocialLinks links={socialOnly} /> : null}
          </div>
        </div>
      </header>

      <section className="section section--tight">
        <div className="container detail-columns">
          <div className="prose" style={{ maxWidth: '72ch' }}>
            <p className="muted">{service.shortDescription}</p>

            {Array.isArray(service.problems) && service.problems.length ? (
              <ServiceList title="Problems this service solves" items={service.problems} />
            ) : null}

            <section aria-labelledby="deliverables-heading">
              <h2 id="deliverables-heading">Features and deliverables</h2>
              <div className="grid grid--2">
                {(service.deliverables ?? []).map((item) => (
                  <article className="panel-card" key={item.title}>
                    <h3 className="panel-card__title">{item.title}</h3>
                    <p className="muted" style={{ marginTop: 8 }}>
                      {item.text}
                    </p>
                  </article>
                ))}
              </div>
            </section>

            {Array.isArray(service.audience) && service.audience.length ? (
              <section aria-labelledby="audience-heading">
                <h2 id="audience-heading">Who needs this service</h2>
                <ul className="service-card__list">
                  {service.audience.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>
            ) : null}

            {Array.isArray(service.process) && service.process.length ? (
              <section aria-labelledby="process-heading">
                <h2 id="process-heading">How FUTURE XY delivers the work</h2>
                <ol className="process" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                  {service.process.map((step, index) => (
                    <li className="process__item" key={step.title}>
                      <span className="process__step">Step {index + 1}</span>
                      <h3 className="process__title">{step.title}</h3>
                      <p className="process__text">{step.text}</p>
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}

            {Array.isArray(service.useCases) && service.useCases.length ? (
              <ServiceList title="Benefits and practical use cases" items={service.useCases} />
            ) : null}

            {Array.isArray(service.technology) && service.technology.length ? (
              <section aria-labelledby="technology-heading">
                <h2 id="technology-heading">Technology</h2>
                <ul className="service-card__list">
                  {service.technology.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>
            ) : null}

            {Array.isArray(service.faqs) && service.faqs.length ? (
              <section aria-labelledby="faq-heading">
                <h2 id="faq-heading">Frequently asked questions</h2>
                <div className="stack">
                  {service.faqs.map((item) => (
                    <article key={item.question}>
                      <h3 style={{ fontSize: '1.0625rem', marginTop: 18 }}>{item.question}</h3>
                      <p className="muted" style={{ marginTop: 8 }}>
                        {item.answer}
                      </p>
                    </article>
                  ))}
                </div>
              </section>
            ) : null}

            {Array.isArray(service.packages) && service.packages.length ? (
              <section aria-labelledby="packages-heading">
                <h2 id="packages-heading">Gifts and packages</h2>
                <div className="package-list" role="list">
                  {service.packages.map((item) => (
                    <div className="package-option" key={item.label} role="listitem">
                      <span>
                        <strong>{item.label}</strong>
                        <small>{item.description}</small>
                      </span>
                      <span className="package-option__price">
                        {item.price === null ? 'Contact for price' : formatBirr(item.price)}
                        <small>{item.duration}</small>
                      </span>
                    </div>
                  ))}
                </div>
                <p className="muted" style={{ marginTop: 12 }}>
                  Every package includes a preview link before delivery. The price and the date are
                  confirmed in writing first.
                </p>
              </section>
            ) : null}

            <section className="cta" style={{ marginTop: 40 }} aria-labelledby="service-cta-heading">
              <div>
                <h2 className="cta__title" id="service-cta-heading">
                  Ready to talk about {service.title}?
                </h2>
                <p className="cta__text">
                  Tell us the goal, the audience and any deadline. You will get an honest answer about
                  scope, timing and price, usually within one business day.
                </p>
              </div>
              <div className="stack" style={{ gap: 10 }}>
                <SupportButtons block />
                <Link className="ui-btn ui-btn--secondary ui-btn--block" to="/contact">
                  Use the contact form
                </Link>
              </div>
            </section>
          </div>

          <aside className="panel-card">
            <h2 className="panel-card__title">Talk to FUTURE XY</h2>
            <p className="muted" style={{ marginTop: 8 }}>
              Send the service you need and a short description of the project. You will get scope,
              timeline and price in writing before any work starts.
            </p>
            <div className="stack" style={{ marginTop: 16 }}>
              <SupportButtons block />
              <Link className="ui-btn ui-btn--secondary ui-btn--block" to="/contact">
                Contact page
              </Link>
              <Link className="ui-btn ui-btn--ghost ui-btn--block" to="/services">
                All digital services
              </Link>
            </div>
          </aside>
        </div>
      </section>

      <section className="section section--bordered">
        <div className="container">
          <div className="section__head">
            <div>
              <span className="eyebrow">Related</span>
              <h2 className="section__title">Other services you may need</h2>
            </div>
            <Link className="ui-btn ui-btn--ghost ui-btn--sm" to="/services">
              All services
            </Link>
          </div>

          <div className="grid grid--4">
            {related.map((item) => (
              <ServiceCard key={item.slug} service={item} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
