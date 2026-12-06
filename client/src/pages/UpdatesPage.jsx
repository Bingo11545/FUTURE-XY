import { useState } from 'react';
import { api } from '../services/api.js';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { formatDate } from '@futurexy/shared';

export function UpdatesPage() {
  usePageMeta({ title: 'Updates', description: 'Latest FUTURE XY announcements and platform updates.' });
  const [page, setPage] = useState(1);
  const { data, loading, error } = useApi(
    (signal) => api.get(`/updates?page=${page}&limit=10`, { signal }),
    [page],
  );
  const items = data?.data ?? [];
  const pagination = data?.pagination;

  return (
    <section className="section">
      <div className="container">
        <h1>System Updates</h1>
        {loading ? <p>Loading…</p> : null}
        {error ? <p>{error.message}</p> : null}
        <div className="stack">
          {items.map((item) => (
            <article key={item._id} className="ui-card" style={{ padding: 20 }}>
              <span className="eyebrow">{item.category}</span>
              <h2>{item.title}</h2>
              <p style={{ whiteSpace: 'pre-wrap' }}>{item.description}</p>
              <p className="form-note">{item.publishedAt ? formatDate(item.publishedAt) : ''}</p>
            </article>
          ))}
        </div>
        {pagination && pagination.totalPages > 1 ? (
          <div style={{ marginTop: 16 }}>
            <button disabled={!pagination.hasPrev} onClick={() => setPage((p) => p - 1)}>Previous</button>
            <button disabled={!pagination.hasNext} onClick={() => setPage((p) => p + 1)}>Next</button>
          </div>
        ) : null}
      </div>
    </section>
  );
}