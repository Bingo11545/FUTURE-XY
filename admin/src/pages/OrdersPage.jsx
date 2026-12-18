import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Modal,
  ORDER_STATUSES,
  Pagination,
  STATUS_LABELS,
  STATUS_TONES,
  Spinner,
  Textarea,
  formatBirr,
  formatDate,
  formatNumber,
  timeAgo,
} from '@futurexy/shared';
import { adminService } from '../services/adminService.js';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';

const statusOptions = ORDER_STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] }));

export function OrdersPage() {
  usePageMeta('Orders');

  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [active, setActive] = useState(null);
  const [giftPhoto, setGiftPhoto] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState('');

  const { data, loading, error, reload } = useApi(
    (signal) =>
      adminService.orders.list({
        page,
        limit: 10,
        status: status === 'all' ? undefined : status,
        search: query || undefined,
      }),
    [status, query, page],
  );

  const orders = data?.data ?? [];
  const pagination = data?.pagination;

  const changeStatus = async (order, nextStatus) => {
    setActionError('');
    try {
      await adminService.orders.update(order._id, { status: nextStatus });
      reload();
    } catch (requestError) {
      setActionError(requestError.message);
    }
  };

  const openNotes = (order) => {
    setActive(order);
    setNotes(order.adminNotes ?? '');
    setActionError('');
    setGiftPhoto('');

    // Gift photos are excluded from list queries, so fetch the detail record.
    if (order.kind === 'gift') {
      adminService.orders
        .get(order._id)
        .then((payload) => setGiftPhoto(payload.data?.giftDetails?.photoDataUrl ?? ''))
        .catch(() => setGiftPhoto(''));
    }
  };

  const saveNotes = async (event) => {
    event.preventDefault();
    if (!active) return;

    setSaving(true);
    setActionError('');
    try {
      await adminService.orders.update(active._id, { adminNotes: notes });
      setActive(null);
      reload();
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div>
        <h1 className="page-title">Orders</h1>
        <p className="page-subtitle">
          Requests submitted from product pages and digital gift pages. An order is pending until
          you confirm it.
        </p>
      </div>

      {actionError ? <Alert tone="error">{actionError}</Alert> : null}

      <section className="panel">
        <div className="panel__head">
          <form
            className="toolbar"
            style={{ flex: 1 }}
            onSubmit={(event) => {
              event.preventDefault();
              setPage(1);
              setQuery(search.trim());
            }}
          >
            <div className="toolbar__search">
              <label className="sr-only" htmlFor="order-search">
                Search orders
              </label>
              <input
                id="order-search"
                className="ui-input"
                type="search"
                placeholder="Search reference, name or product"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <Button type="submit" variant="secondary" size="sm">
              Search
            </Button>
          </form>
          <span className="toolbar__meta">{pagination ? `${formatNumber(pagination.total)} total` : ''}</span>
        </div>

        <div className="panel__body" style={{ paddingBottom: 12 }}>
          <div className="filters">
            {['all', ...ORDER_STATUSES].map((item) => (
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

        {error ? (
          <p className="table__empty">{error.message}</p>
        ) : loading ? (
          <Spinner label="Loading orders…" />
        ) : orders.length === 0 ? (
          <p className="table__empty">
            {query || status !== 'all' ? 'No orders match this filter.' : 'No orders yet.'}
          </p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Customer</th>
                  <th>Product</th>
                  <th>Price</th>
                  <th>Created</th>
                  <th>Status</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id}>
                    <td>
                      <span className="table__strong">{order.reference}</span>
                      <div style={{ fontSize: '0.7rem' }} title={formatDate(order.createdAt)}>
                        {timeAgo(order.createdAt)}
                      </div>
                    </td>
                    <td>
                      <span className="table__strong">{order.customerName}</span>
                      <div style={{ fontSize: '0.7rem' }}>
                        {order.kind === 'gift' ? order.phone || order.email : order.telegram}
                      </div>
                    </td>
                    <td>
                      {order.productName}
                      <div style={{ fontSize: '0.7rem' }}>
                        {order.kind === 'gift' && order.recipientName
                          ? `For ${order.recipientName} · `
                          : ''}
                        {order.packageLabel}
                      </div>
                    </td>
                    <td>{order.price === null ? 'Contact' : formatBirr(order.price)}</td>
                    <td>{formatDate(order.createdAt)}</td>
                    <td>
                      <Badge tone={STATUS_TONES[order.status]}>{STATUS_LABELS[order.status]}</Badge>
                    </td>
                    <td>
                      <div className="table__actions">
                        <select
                          className="ui-select"
                          aria-label={`Status for ${order.reference}`}
                          value={order.status}
                          onChange={(event) => changeStatus(order, event.target.value)}
                          style={{ height: 32, fontSize: '0.75rem', width: 132 }}
                        >
                          {statusOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                        <Button size="sm" variant="ghost" onClick={() => openNotes(order)}>
                          Notes
                        </Button>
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

      <Modal
        open={Boolean(active)}
        title={`Order notes · ${active?.reference ?? ''}`}
        onClose={() => setActive(null)}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setActive(null)} disabled={saving}>
              Cancel
            </Button>
            <Button size="sm" onClick={saveNotes} loading={saving}>
              Save notes
            </Button>
          </>
        }
      >
        <div className="stack">
          <p className="muted" style={{ fontSize: '0.8125rem' }}>
            {active?.productName} · {active?.packageLabel} ·{' '}
            {active?.kind === 'gift' ? active?.phone || active?.email : active?.telegram}
            {active?.customerNote ? ` · “${active.customerNote}”` : ''}
          </p>

          {active?.kind === 'gift' ? (
            <div
              className="stack"
              style={{ fontSize: '0.8125rem', gap: 6, padding: 12, border: '1px solid var(--color-border)', borderRadius: 8 }}
            >
              <strong>Digital gift details</strong>
              <span>Recipient: {active?.recipientName || '—'}</span>
              <span>Theme: {active?.giftDetails?.theme || '—'}</span>
              <span>Colors: {active?.giftDetails?.colors || '—'}</span>
              <span>Music: {active?.giftDetails?.musicPreference || '—'}</span>
              <span>Demo: {active?.giftDetails?.demoSlug || '—'}</span>
              <span>Message: {active?.giftDetails?.message || '—'}</span>
              <span>Instructions: {active?.giftDetails?.instructions || '—'}</span>
              {giftPhoto ? (
                <img
                  src={giftPhoto}
                  alt={`Recipient photo for ${active?.reference ?? 'gift order'}`}
                  style={{ width: '100%', maxWidth: 220, borderRadius: 8, marginTop: 4 }}
                />
              ) : (
                <span className="muted">No recipient photo uploaded.</span>
              )}
            </div>
          ) : null}
          <Textarea
            id="adminNotes"
            label="Internal notes"
            rows={4}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            hint="Only visible in the dashboard"
          />
        </div>
      </Modal>
    </>
  );
}
