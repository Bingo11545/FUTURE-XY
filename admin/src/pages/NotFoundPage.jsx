import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="panel">
      <div className="panel__body" style={{ textAlign: 'center', padding: '48px 24px' }}>
        <span className="ui-badge">404</span>
        <h1 className="page-title" style={{ marginTop: 14 }}>
          This page does not exist
        </h1>
        <p className="page-subtitle">The dashboard route could not be found.</p>
        <div style={{ marginTop: 20 }}>
          <Link className="ui-btn ui-btn--primary ui-btn--sm" to="/">
            Back to dashboard
          </Link>
        </div>
      </div>
    </section>
  );
}
