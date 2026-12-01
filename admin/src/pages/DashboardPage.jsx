import { Link } from 'react-router-dom';
import {
  Alert,
  Badge,
  STATUS_LABELS,
  STATUS_TONES,
  Spinner,
  formatBirr,
  formatDate,
  formatNumber,
  timeAgo,
} from '@futurexy/shared';
import { adminService } from '../services/adminService.js';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';

function Stat({ label, value, note }) {
  return (
    <article className="stat">
      <div className="stat__label">{label}</div>
      <div className="stat__value">{formatNumber(value)}</div>
      {note ? <p className="stat__note">{note}</p> : null}
    </article>
  );
}

export function DashboardPage() {
  usePageMeta('Dashboard');

  const { data, loading, error, reload } = useApi(
    () => adminService.dashboard().then((payload) => payload.data),
    [],
  );

  if (loading) return <Spinner label="Loading dashboard…" />;

  if (error) {
    return (
      <Alert tone="error" title="Dashboard could not be loaded">
        {error.message}{' '}
        <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={reload}>
          Try again
        </button>
      </Alert>
    );
  }

  const counts = data.counts;
  const recentOrders = data.recentOrders ?? [];
  const recentMessages = data.recentMessages ?? [];

  return (
    <>
      <div>
        <h1 className="page-title">Overview</h1>
        <p className="page-subtitle">Live figures across services, digital products, orders and messages.</p>
      </div>

      <div className="stats">
        <Stat label="Services" value={counts.services} note={`${counts.publishedServices} published`} />
        <Stat label="Digital products" value={counts.products} note={`${counts.publishedProducts} published`} />
        <Stat label="Pending orders" value={counts.pendingOrders} note={`${counts.orders} orders total`} />
        <Stat label="Messages" value={counts.messages} note={`${counts.unreadMessages} unread`} />
      </div>

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Latest orders</h2>
          <Link className="ui-btn ui-btn--secondary ui-btn--sm" to="/orders">
            Manage orders
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <p className="table__empty">No orders yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Customer</th>
                  <th>Product</th>
                  <th>Price</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td>
                      <span className="table__strong">{order.reference}</span>
                      <div style={{ fontSize: '0.7rem' }}>{timeAgo(order.createdAt)}</div>
                    </td>
                    <td>{order.customerName}</td>
                    <td>
                      {order.productName}
                      <div style={{ fontSize: '0.7rem' }}>{order.packageLabel}</div>
                    </td>
                    <td>{order.price === null ? 'Contact' : formatBirr(order.price)}</td>
                    <td>
                      <Badge tone={STATUS_TONES[order.status]}>{STATUS_LABELS[order.status]}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Recent messages</h2>
          <Link className="ui-btn ui-btn--secondary ui-btn--sm" to="/messages">
            View all
          </Link>
        </div>

        {recentMessages.length === 0 ? (
          <p className="table__empty">No messages have been submitted yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>From</th>
                  <th>Subject</th>
                  <th>Received</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentMessages.map((message) => (
                  <tr key={message._id}>
                    <td>
                      <span className="table__strong">{message.name}</span>
                      <div style={{ fontSize: '0.7rem' }}>{message.email}</div>
                    </td>
                    <td>{message.subject}</td>
                    <td title={formatDate(message.createdAt)}>{timeAgo(message.createdAt)}</td>
                    <td>
                      <Badge tone={STATUS_TONES[message.status] ?? 'neutral'}>
                        {STATUS_LABELS[message.status] ?? message.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
