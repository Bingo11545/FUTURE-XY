import { Link, useParams } from 'react-router-dom';
import { Badge, SocialLinks, SupportButtons } from '@futurexy/shared';
import { getRelatedServices, getServiceBySlug } from '../data/services.js';
import { clientEnv } from '../config/env.js';
import { serviceNode } from '../seo/structuredData.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useSiteSettings } from '../app/providers/SettingsProvider.jsx';
import { ServiceCard } from '../components/cards/ServiceCard.jsx';

export function ServiceDetailsPage() {
  const { slug } = useParams();
  const service = getServiceBySlug(slug);
  const related = getRelatedServices(slug);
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
    structuredData: service ? serviceNode(clientEnv.siteUrl, service, serviceUrl) : null,
  });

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
          <h1 className="page-head__title">{service.title}</h1>
          <p className="page-head__lead">{service.shortDescription}</p>
          <div className="page-head__actions">
            <SupportButtons />
            {socialOnly.length ? <SocialLinks links={socialOnly} /> : null}
          </div>
        </div>
      </header>

      <section className="section section--tight">
        <div className="container detail-columns">
          <div className="prose" style={{ maxWidth: '68ch' }}>
            <h2 style={{ marginTop: 0 }}>What this includes</h2>
            <p className="muted">{service.fullDescription}</p>

            <h2>Features</h2>
            <ul className="service-card__list">
              {service.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>

            <h2>Benefits</h2>
            <ul className="service-card__list">
              {service.benefits.map((benefit) => (
                <li key={benefit}>{benefit}</li>
              ))}
            </ul>

            {service.technology?.length ? (
              <>
                <h2>Technology</h2>
                <ul className="service-card__list">
                  {service.technology.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>

          <aside className="panel-card">
            <h2 className="panel-card__title">Start a conversation</h2>
            <p className="muted" style={{ marginTop: 8 }}>
              Tell us the goal and any deadline. You will get an honest answer about scope, timing and
              price — usually within one business day.
            </p>
            <div className="stack" style={{ marginTop: 16 }}>
              <SupportButtons block />
              <Link className="ui-btn ui-btn--secondary ui-btn--block" to="/contact">
                Use the contact form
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

          <div className="grid grid--3">
            {related.map((item) => (
              <ServiceCard key={item.slug} service={item} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
