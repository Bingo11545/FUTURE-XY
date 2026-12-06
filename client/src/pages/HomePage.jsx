import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import {
  DIVISIONS,
  PROCESS_STEPS,
  Button,
  TECH_STACK,
  TelegramButton,
} from '@futurexy/shared';
import { productService } from '../services/productService.js';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { ServiceCard } from '../components/cards/ServiceCard.jsx';
import { ProductCard } from '../components/cards/ProductCard.jsx';
import { ProjectCard } from '../components/cards/ProjectCard.jsx';
import { CommunitySection } from '../sections/home/CommunitySection.jsx';
import { Reveal } from '../components/fx/Reveal.jsx';
import { ProductGridSkeleton } from '../components/ui/Skeleton.jsx';
import { services } from '../data/services.js';
import { featuredProjects } from '../data/projects.js';
import { HeroSection } from '../sections/home/HeroSection.jsx';

export function HomePage() {
  usePageMeta({
    description:
      'FUTURE XY builds websites, SEO, advertising and automation, and provides purchasing assistance for supported digital products and subscriptions.',
    keywords: [
      'FUTURE XY',
      'website development',
      'SEO services',
      'digital marketing',
      'Telegram bot development',
      'PWA development',
      'digital products',
    ],
    canonicalPath: '/',
  });

  const [productsEnabled, setProductsEnabled] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setProductsEnabled(true), 0);
    return () => window.clearTimeout(id);
  }, []);

  const { data: products, loading: productsLoading } = useApi(
    () => (productsEnabled ? productService.featured() : Promise.resolve(null)),
    [productsEnabled],
  );

  return (
    <>
      <HeroSection />

      <section className="section section--tight" aria-labelledby="divisions-title">
        <div className="container">
          <Reveal className="section__head">
            <div>
              <span className="eyebrow">Two divisions</span>
              <h2 className="section__title" id="divisions-title">
                One company, two ways to work with us
              </h2>
            </div>
          </Reveal>

          <Reveal className="grid grid--2" delay={80}>
            {DIVISIONS.map((division) => (
              <article className={`division-card division-card--${division.key}`} key={division.key}>
                <span className="eyebrow">{division.eyebrow}</span>
                <h3 className="division-card__title">{division.title}</h3>
                <p className="division-card__text">{division.description}</p>
                <Link className="division-card__link" to={division.to}>
                  {division.cta}
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </article>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="section" aria-labelledby="services-title">
        <div className="container">
          <Reveal className="section__head">
            <div>
              <span className="eyebrow">Division A · Digital services</span>
              <h2 className="section__title" id="services-title">
                Services built around business outcomes
              </h2>
            </div>
            <Link className="ui-btn ui-btn--ghost ui-btn--sm" to="/services">
              All services
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </Reveal>

          <Reveal className="grid grid--3" delay={60}>
            {services.slice(0, 9).map((service) => (
              <ServiceCard key={service.slug} service={service} />
            ))}
          </Reveal>
        </div>
      </section>

      <section className="section section--bordered" aria-labelledby="products-title">
        <div className="container">
          <Reveal className="section__head">
            <div>
              <span className="eyebrow">Division B · Digital products</span>
              <h2 className="section__title" id="products-title">
                Subscriptions, coins and purchasing assistance
              </h2>
              <p className="section__lead" style={{ marginTop: 12 }}>
                Access supported digital subscriptions, coins, and purchasing assistance through
                FUTURE XY.
              </p>
            </div>
            <Link className="ui-btn ui-btn--ghost ui-btn--sm" to="/products">
              All products
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </Reveal>

          {productsLoading || !productsEnabled ? <ProductGridSkeleton /> : null}

          {!productsLoading && productsEnabled && products?.length ? (
            <Reveal className="grid grid--3 product-grid" delay={60}>
              {products.map((product) => (
                <ProductCard key={product.slug} product={product} />
              ))}
            </Reveal>
          ) : null}

          {!productsLoading && productsEnabled && !products?.length ? (
            <p className="empty">Digital products are being prepared.</p>
          ) : null}
        </div>
      </section>

      <section className="section section--bordered" aria-labelledby="projects-title">
        <div className="container">
          <Reveal className="section__head">
            <div>
              <span className="eyebrow">Our projects</span>
              <h2 className="section__title" id="projects-title">
                Real projects. Practical solutions.
              </h2>
              <p className="projects-section__lead">
                Digital experiences built to grow — case studies of businesses we have built,
                optimized and brought online.
              </p>
            </div>
            <Link className="ui-btn ui-btn--ghost ui-btn--sm" to="/projects">
              All projects
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </Reveal>

          <Reveal className={`grid${featuredProjects.length > 1 ? ' grid--2' : ''} project-grid`} delay={60}>
            {featuredProjects.map((project) => (
              <ProjectCard key={project.slug} project={project} featured />
            ))}
          </Reveal>
        </div>
      </section>

      <CommunitySection />

      <section className="section section--bordered" aria-labelledby="process-title">
        <div className="container">
          <Reveal className="section__head">
            <div>
              <span className="eyebrow">How we work</span>
              <h2 className="section__title" id="process-title">
                A predictable path from idea to launch
              </h2>
            </div>
          </Reveal>

          <Reveal as="ol" className="process" delay={60}>
            {PROCESS_STEPS.map((step) => (
              <li className="process__item" key={step.step}>
                <span className="process__step">{step.step}</span>
                <h3 className="process__title">{step.title}</h3>
                <p className="process__text">{step.description}</p>
              </li>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="section section--bordered" aria-labelledby="stack-title">
        <div className="container">
          <Reveal className="section__head">
            <div>
              <span className="eyebrow">Technology</span>
              <h2 className="section__title" id="stack-title">
                Modern tools, chosen for longevity
              </h2>
            </div>
          </Reveal>

          <Reveal className="grid grid--2" delay={60}>
            {TECH_STACK.map((group) => (
              <article className="ui-card" key={group.group} style={{ padding: 24 }}>
                <h3 style={{ fontSize: '1rem' }}>{group.group}</h3>
                <ul className="service-card__list" style={{ marginTop: 14 }}>
                  {group.items.map((item) => (
                    <li key={item}>
                      <CheckCircle2 size={13} style={{ marginTop: 4, color: 'var(--color-success)' }} aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <Reveal className="cta">
            <div>
              <h2 className="cta__title">Have a project or an order in mind?</h2>
              <p className="cta__text">
                Tell us what you need and we will reply with next steps, timeline and price. Digital
                product orders are confirmed in writing before payment.
              </p>
            </div>
            <div className="row" style={{ gap: 10 }}>
              <Button as={Link} to="/contact" size="lg">
                Start Your Project
                <ArrowRight size={16} aria-hidden="true" />
              </Button>
              <TelegramButton size="lg" label="Order via Telegram" />
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
