import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Pagination,
  Spinner,
  formatDate,
  formatNumber,
} from '@futurexy/shared';
import { api } from '../services/api.js';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';

export function NewsletterPage() {
  usePageMeta('Newsletter');

  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [preview, setPreview] = useState(false);
  const [sending, setSending] = useState(false);
  const [campaignResult, setCampaignResult] = useState(null);

  const { data, loading, error, reload } = useApi(
    (signal) => {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (status !== 'all') params.set('status', status);
      if (query) params.set('search', query);
      return api.get(`/admin/newsletter/subscribers?${params.toString()}`, { signal });
    },
    [status, query, page],
  );

  const { data: statsData, reload: reloadStats } = useApi(
    (signal) => api.get('/admin/newsletter/stats', { signal }),
    [],
  );

  const subscribers = data?.data ?? [];
  const pagination = data?.pagination;
  const stats = statsData?.data ?? {};

  const applySearch = (event) => {
    event.preventDefault();
    setPage(1);
    setQuery(search.trim());
  };

  const unsubscribe = async (id) => {
    setBusyId(id);
    setActionError('');
    setActionMessage('');
    try {
      await api.post(`/admin/newsletter/subscribers/${id}/unsubscribe`);
      setActionMessage('Subscriber unsubscribed.');
      reload();
      reloadStats();
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setBusyId(null);
    }
  };

  const exportCsv = async () => {
    try {
      await api.download('/admin/newsletter/export', 'verified-subscribers.csv');
    } catch (requestError) {
      setActionError(requestError.message);
    }
  };

  const sendCampaign = async (event) => {
    event.preventDefault();
    if (!window.confirm('Send this campaign to all verified subscribers?')) return;
    setSending(true);
    setActionError('');
    setActionMessage('');
    setCampaignResult(null);
    try {
      const response = await api.post('/admin/newsletter/campaigns/send', { subject, content });
      setCampaignResult(response?.data ?? null);
      setActionMessage('Campaign processing complete.');
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div>
        <h1 className="page-title">Newsletter</h1>
        <p className="page-subtitle">Manage subscribers and send announcements.</p>
      </div>

      <section className="panel" style={{ marginBottom: 24 }}>
        <div className="panel__head">
          <h2 className="panel__title">Subscriber stats</h2>
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            Export verified CSV
          </Button>
        </div>
        <div className="panel__body" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
          <div><strong>{formatNumber(stats.total ?? 0)}</strong><div>Total</div></div>
          <div><strong>{formatNumber(stats.subscribed ?? 0)}</strong><div>Verified</div></div>
          <div><strong>{formatNumber(stats.pending ?? 0)}</strong><div>Pending</div></div>
          <div><strong>{formatNumber(stats.unsubscribed ?? 0)}</strong><div>Unsubscribed</div></div>
        </div>
      </section>

      <section className="panel" style={{ marginBottom: 24 }}>
        <div className="panel__head">
          <h2 className="panel__title">Compose campaign</h2>
        </div>
        <form className="panel__body" onSubmit={sendCampaign} style={{ display: 'grid', gap: 12 }}>
          <input
            className="ui-input"
            type="text"
            placeholder="Subject"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            required
          />
          <textarea
            className="ui-input"
            rows={8}
            placeholder="Email content"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            required
          />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Button type="button" variant="ghost" size="sm" onClick={() => setPreview((value) => !value)}>
              {preview ? 'Hide preview' : 'Preview'}
            </Button>
            <Button type="submit" size="sm" disabled={sending}>
              {sending ? 'Sending…' : 'Send to verified subscribers'}
            </Button>
          </div>
          {preview ? (
            <div style={{ border: '1px solid var(--color-border)', borderRadius: 8, padding: 16 }}>
              <h3 style={{ marginTop: 0 }}>{subject || 'Subject preview'}</h3>
              <p style={{ whiteSpace: 'pre-wrap' }}>{content}</p>
            </div>
          ) : null}
          {campaignResult ? (
            <Alert tone="success">
              Sent {formatNumber(campaignResult.sent)} of {formatNumber(campaignResult.total)} (failed {formatNumber(campaignResult.failed)}). SMTP acceptance is not guaranteed delivery.
            </Alert>
          ) : null}
        </form>
      </section>

      <section className="panel">
        <div className="panel__head">
          <form className="toolbar" onSubmit={applySearch} style={{ flex: 1 }}>
            <div className="toolbar__search">
              <label className="sr-only" htmlFor="newsletter-search">
                Search subscribers
              </label>
              <input
                id="newsletter-search"
                className="ui-input"
                type="search"
                placeholder="Search email"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <Button type="submit" variant="secondary" size="sm">
              Search
            </Button>
          </form>
          <span className="toolbar__meta">
            {pagination ? `${formatNumber(pagination.total)} total` : ''}
          </span>
        </div>

        <div className="panel__body" style={{ paddingBottom: 12 }}>
          <div className="filters">
            {['all', 'pending', 'subscribed', 'unsubscribed'].map((item) => (
              <button
                key={item}
                type="button"
                className={`filters__btn${item === status ? ' is-active' : ''}`}
                onClick={() => {
                  setStatus(item);
                  setPage(1);
                }}
              >
                {item === 'all' ? 'All' : item.charAt(0).toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {actionError ? (
          <div className="panel__body" style={{ paddingTop: 0 }}>
            <Alert tone="error">{actionError}</Alert>
          </div>
        ) : null}
        {actionMessage ? (
          <div className="panel__body" style={{ paddingTop: 0 }}>
            <Alert tone="success">{actionMessage}</Alert>
          </div>
        ) : null}

        {error ? (
          <p className="table__empty">{error.message}</p>
        ) : loading ? (
          <Spinner label="Loading subscribers…" />
        ) : subscribers.length === 0 ? (
          <p className="table__empty">
            {query || status !== 'all' ? 'No subscribers match this filter.' : 'No subscribers yet.'}
          </p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Subscribed</th>
                  <th>Created</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {subscribers.map((subscriber) => (
                  <tr key={subscriber._id}>
                    <td>{subscriber.email}</td>
                    <td>
                      <Badge tone={subscriber.status === 'subscribed' ? 'success' : subscriber.status === 'pending' ? 'warning' : 'neutral'}>
                        {subscriber.status}
                      </Badge>
                    </td>
                    <td title={subscriber.subscribedAt ? formatDate(subscriber.subscribedAt) : ''}>
                      {subscriber.subscribedAt ? formatDate(subscriber.subscribedAt) : '—'}
                    </td>
                    <td title={formatDate(subscriber.createdAt)}>{formatDate(subscriber.createdAt)}</td>
                    <td>
                      <div className="table__actions">
                        {subscriber.status !== 'unsubscribed' ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => unsubscribe(subscriber._id)}
                            disabled={busyId === subscriber._id}
                          >
                            Unsubscribe
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination && pagination.totalPages > 1 ? (
          <div className="panel__body" style={{ borderTop: '1px solid var(--color-border)' }}>
            <Pagination page={pagination.page} totalPages={pagination.totalPages} onChange={setPage} />
          </div>
        ) : null}
      </section>
    </>
  );
}