import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  CONTACT_STATUSES,
  Pagination,
  STATUS_LABELS,
  STATUS_TONES,
  Spinner,
  formatDate,
  formatNumber,
  timeAgo,
} from '@futurexy/shared';
import { api } from '../services/api.js';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';

const STATUS_FILTERS = ['all', ...CONTACT_STATUSES];

export function MessagesPage() {
  usePageMeta('Messages');

  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

  const { data, loading, error, reload } = useApi(
    (signal) => {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (status !== 'all') params.set('status', status);
      if (query) params.set('search', query);
      return api.get(`/admin/messages?${params.toString()}`, { signal });
    },
    [status, query, page],
  );

  const messages = data?.data ?? [];
  const pagination = data?.pagination;

  const applySearch = (event) => {
    event.preventDefault();
    setPage(1);
    setQuery(search.trim());
  };

  const changeStatus = async (id, nextStatus) => {
    setBusyId(id);
    setActionError('');
    try {
      await api.patch(`/admin/messages/${id}`, { status: nextStatus });
      reload();
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <div>
        <h1 className="page-title">Messages</h1>
        <p className="page-subtitle">Enquiries submitted through the website contact form.</p>
      </div>

      <section className="panel">
        <div className="panel__head">
          <form className="toolbar" onSubmit={applySearch} style={{ flex: 1 }}>
            <div className="toolbar__search">
              <label className="sr-only" htmlFor="message-search">
                Search messages
              </label>
              <input
                id="message-search"
                className="ui-input"
                type="search"
                placeholder="Search name, email or subject"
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
            {STATUS_FILTERS.map((item) => (
              <button
                key={item}
                type="button"
                className={`filters__btn${item === status ? ' is-active' : ''}`}
                onClick={() => {
                  setStatus(item);
                  setPage(1);
                }}
              >
                {item === 'all' ? 'All' : STATUS_LABELS[item]}
              </button>
            ))}
          </div>
        </div>

        {actionError ? (
          <div className="panel__body" style={{ paddingTop: 0 }}>
            <Alert tone="error">{actionError}</Alert>
          </div>
        ) : null}

        {error ? (
          <p className="table__empty">{error.message}</p>
        ) : loading ? (
          <Spinner label="Loading messages…" />
        ) : messages.length === 0 ? (
          <p className="table__empty">
            {query || status !== 'all'
              ? 'No messages match this filter.'
              : 'No messages have been submitted yet.'}
          </p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>From</th>
                  <th>Subject</th>
                  <th>Service</th>
                  <th>Received</th>
                  <th>Status</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {messages.map((message) => (
                  <tr key={message._id}>
                    <td>
                      <span className="table__strong">{message.name}</span>
                      <div style={{ fontSize: '0.75rem' }}>{message.email}</div>
                    </td>
                    <td title={message.message}>{message.subject}</td>
                    <td>{message.service || '—'}</td>
                    <td title={formatDate(message.createdAt)}>{timeAgo(message.createdAt)}</td>
                    <td>
                      <Badge tone={STATUS_TONES[message.status] ?? 'neutral'}>
                        {STATUS_LABELS[message.status] ?? message.status}
                      </Badge>
                    </td>
                    <td>
                      <div className="table__actions">
                        {message.status === 'unread' ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => changeStatus(message._id, 'read')}
                            disabled={busyId === message._id}
                          >
                            Mark read
                          </Button>
                        ) : null}
                        {message.status !== 'replied' && message.status !== 'archived' ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => changeStatus(message._id, 'replied')}
                            disabled={busyId === message._id}
                          >
                            Replied
                          </Button>
                        ) : null}
                        {message.status !== 'archived' ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => changeStatus(message._id, 'archived')}
                            disabled={busyId === message._id}
                          >
                            Archive
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => changeStatus(message._id, 'read')}
                            disabled={busyId === message._id}
                          >
                            Restore
                          </Button>
                        )}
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
