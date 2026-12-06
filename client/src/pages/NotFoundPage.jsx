import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@futurexy/shared';
import { usePageMeta } from '../hooks/usePageMeta.js';

export function NotFoundPage() {
  usePageMeta({
    title: 'Page not found',
    description: 'This page does not exist.',
    noindex: true,
  });

  return (
    <section className="section" style={{ minHeight: '52vh', display: 'grid', placeItems: 'center' }}>
      <div className="container" style={{ textAlign: 'center', maxWidth: 520 }}>
        <span className="eyebrow" style={{ justifyContent: 'center' }}>
          404
        </span>
        <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.6rem)', marginTop: 14 }}>
          This page does not exist
        </h1>
        <p className="muted" style={{ marginTop: 12 }}>
          The link may be outdated, or the page has moved. Start from the homepage or browse the
          services.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 24, flexWrap: 'wrap' }}>
          <Button as={Link} to="/">
            <ArrowLeft size={15} aria-hidden="true" />
            Back home
          </Button>
          <Button as={Link} to="/services" variant="secondary">
            View services
          </Button>
        </div>
      </div>
    </section>
  );
}
