import { useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  Input,
  Pagination,
  Select,
  Spinner,
  formatNumber,
  timeAgo,
} from '@futurexy/shared';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { adminService } from '../services/adminService.js';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useAuth } from '../app/providers/AuthProvider.jsx';
import {
  ACTION_LABELS,
  ACTION_TONES,
  EVENT_LABELS,
  SEVERITY_LABELS,
  SEVERITY_TONES,
  eventLabel,
} from '../utils/security.js';

const RANGES = [
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
];

const SEVERITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

const STATUSES = [
  { value: 'open', label: 'Open' },
  { value: 'handled', label: 'Acknowledged' },
  { value: 'review', label: 'Needs review' },
];

const TYPE_OPTIONS = Object.entries(EVENT_LABELS).map(([value, label]) => ({ value, label }));

function Stat({ label, value, note, tone }) {
  return (
    <article className={`stat${tone ? ` stat--${tone}` : ''}`}>
      <div className="stat__label">{label}</div>
      <div className="stat__value">{formatNumber(value)}</div>
      {note ? <p className="stat__note">{note}</p> : null}
    </article>
  );
}

export function SecurityCenterPage() {
  usePageMeta('Security Center');

  const { admin } = useAuth();
  const permissions = admin?.permissions ?? [];
  const canManage = permissions.includes('security.manage');
  const canBlock = permissions.includes('security.blocks');

  const [range, setRange] = useState('7d');
  const [type, setType] = useState('');
  const [severity, setSeverity] = useState('');
  const [status, setStatus] = useState('');
  const [ip, setIp] = useState('');
  const [ipQuery, setIpQuery] = useState('');
  const [page, setPage] = useState(1);

  const [confirm, setConfirm] = useState(null);
  const [working, setWorking] = useState(false);
  const [feedback, setFeedback] = useState('');

  const overview = useApi(
    (signal) => adminService.security.overview({ signal }).then((payload) => payload.data),
    [],
  );

  const filter = useMemo(
    () => ({ range, type: type || undefined, severity: severity || undefined, status: status || undefined, ip: ipQuery || undefined, page, limit: 15 }),
    [range, type, severity, status, ipQuery, page],
  );

  const events = useApi(() => adminService.security.events(filter), [filter]);
  const eventItems = events.data?.data ?? [];
  const eventPages = events.data?.pagination?.totalPages ?? 1;

  const runAction = async () => {
    if (!confirm) return;
    setWorking(true);
    setFeedback('');
    try {
      if (confirm.kind === 'block') {
        await adminService.security.block({
          value: confirm.ip,
          duration: '24h',
          reason: 'Blocked from the Security Center',
        });
        setFeedback(`${confirm.ip} blocked for 24 hours.`);
      } else {
        await adminService.security.handleEvent(confirm.id, '');
        setFeedback('Event acknowledged.');
      }
      setConfirm(null);
      overview.reload();
      events.reload();
    } catch (error) {
      setFeedback(error.message);
    } finally {
      setWorking(false);
    }
  };

  if (overview.loading && !overview.data) return <Spinner label="Loading security overview…" />;

  if (overview.error && !overview.data) {
    return (
      <Alert tone="error" title="Security overview could not be loaded">
        {overview.error.message}{' '}
        <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={overview.reload}>
          Try again
        </button>
      </Alert>
    );
  }

  const data = overview.data;
  const counts = data.counts;

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Security Center</h1>
          <p className="page-subtitle">
            Detection, blocking and audit activity across the site and the API.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={overview.reload} loading={overview.loading}>
          Refresh
        </Button>
      </div>

      {feedback ? <Alert tone="info">{feedback}</Alert> : null}

      {counts.criticalOpen > 0 ? (
        <Alert tone="error" title="Security events need review">
          {counts.criticalOpen} escalation(s) are waiting for acknowledgement. Review them in the
          activity list below.
        </Alert>
      ) : null}

      <div className="security-status">
        <div className={`security-status__icon${data.status.ipBlocking ? ' is-ok' : ' is-off'}`}>
          {data.status.ipBlocking ? <ShieldCheck size={22} /> : <ShieldAlert size={22} />}
        </div>
        <div>
          <strong>{data.status.ipBlocking ? 'Firewall active' : 'IP blocking disabled'}</strong>
          <p>
            Automatic blocking {data.status.autoBlock ? 'on' : 'off'} · alerts{' '}
            {data.status.alerts ? 'on' : 'off'} · HTTPS {data.status.https ? 'yes' : 'not detected'} ·
            MFA not configured
          </p>
        </div>
      </div>

      <div className="stats">
        <Stat label="Blocked IPs" value={counts.blockedTotal} note={`${counts.tempBlocks} temporary`} />
        <Stat label="Failed logins" value={counts.failedLogins} note="Last 24 hours" />
        <Stat label="Suspicious requests" value={counts.suspicious} note="Last 24 hours" />
        <Stat label="Rate limits" value={counts.rateLimits} note="Last 24 hours" />
        <Stat label="Unauthorized" value={counts.unauthorized} note="Denied access attempts" />
        <Stat
          label="Needs review"
          value={counts.criticalOpen}
          note="Unacknowledged escalations"
          tone={counts.criticalOpen > 0 ? 'danger' : undefined}
        />
        <Stat label="Admin sessions" value={counts.activeSessions} note="Active now" />
        <Stat label="All events" value={counts.events24h} note="Last 24 hours" />
      </div>

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Top sources</h2>
          <span className="toolbar__meta">Last 7 days</span>
        </div>
        <div className="panel__body">
          {data.topOffenders.length === 0 ? (
            <p className="table__empty">No repeated sources detected.</p>
          ) : (
            <ul className="offender-list">
              {data.topOffenders.map((row) => (
                <li key={row.ip}>
                  <span className="mono">{row.ip}</span>
                  <span className="offender-list__meta">
                    {row.country || 'Unknown'} · {formatNumber(row.events)} events ·{' '}
                    {timeAgo(row.lastSeen)}
                  </span>
                  {canBlock ? (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => setConfirm({ kind: 'block', ip: row.ip })}
                    >
                      Block 24h
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Security activity</h2>
          <span className="toolbar__meta">{formatNumber(counts.events24h)} events today</span>
        </div>

        <div className="panel__body filterbar">
          <Select
            id="range"
            label="Period"
            options={RANGES}
            value={range}
            onChange={(event) => {
              setPage(1);
              setRange(event.target.value);
            }}
          />
          <Select
            id="type"
            label="Event"
            placeholder="All events"
            options={TYPE_OPTIONS}
            value={type}
            onChange={(event) => {
              setPage(1);
              setType(event.target.value);
            }}
          />
          <Select
            id="severity"
            label="Severity"
            placeholder="All severities"
            options={SEVERITIES}
            value={severity}
            onChange={(event) => {
              setPage(1);
              setSeverity(event.target.value);
            }}
          />
          <Select
            id="status"
            label="Status"
            placeholder="Any status"
            options={STATUSES}
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
            }}
          />
          <form
            className="filterbar__search"
            onSubmit={(event) => {
              event.preventDefault();
              setPage(1);
              setIpQuery(ip.trim());
            }}
          >
            <Input
              id="ip"
              label="IP address"
              placeholder="203.0.113."
              value={ip}
              onChange={(event) => setIp(event.target.value)}
            />
            <Button type="submit" size="sm" variant="secondary">
              Filter
            </Button>
          </form>
        </div>

        {events.loading && !events.data ? (
          <div className="panel__body">
            <Spinner label="Loading events…" />
          </div>
        ) : events.error ? (
          <div className="panel__body">
            <Alert tone="error">{events.error.message}</Alert>
          </div>
        ) : eventItems.length === 0 ? (
          <p className="table__empty">No security events match these filters.</p>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table security-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Event</th>
                    <th>Severity</th>
                    <th>Action</th>
                    <th>Source</th>
                    <th>Endpoint</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {eventItems.map((event) => (
                    <tr key={event._id}>
                      <td data-label="Time" title={new Date(event.createdAt).toLocaleString()}>
                        {timeAgo(event.createdAt)}
                      </td>
                      <td data-label="Event">
                        <span className="table__strong">{eventLabel(event.type)}</span>
                        <div className="security-sub">{event.description}</div>
                      </td>
                      <td data-label="Severity">
                        <Badge tone={SEVERITY_TONES[event.severity] ?? 'neutral'}>
                          {SEVERITY_LABELS[event.severity] ?? event.severity}
                        </Badge>
                      </td>
                      <td data-label="Action">
                        <Badge tone={ACTION_TONES[event.action] ?? 'neutral'}>
                          {ACTION_LABELS[event.action] ?? event.action}
                        </Badge>
                        {event.handled ? <div className="security-sub">Acknowledged</div> : null}
                      </td>
                      <td data-label="Source">
                        <span className="mono">{event.ip || 'Unknown'}</span>
                        <div className="security-sub">
                          {event.country || 'Unknown'} · {event.method} {event.statusCode || ''}
                        </div>
                      </td>
                      <td data-label="Endpoint">
                        <span className="mono security-path">{event.path || '—'}</span>
                      </td>
                      <td data-label="Manage">
                        {canManage && !event.handled && event.requiresReview ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setConfirm({ kind: 'ack', id: event._id })}
                          >
                            Acknowledge
                          </Button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {eventPages > 1 ? (
              <div className="panel__body" style={{ borderTop: '1px solid var(--color-border)' }}>
                <Pagination page={page} totalPages={eventPages} onChange={setPage} />
              </div>
            ) : null}
          </>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.kind === 'ack' ? 'Acknowledge this event?' : 'Block this address?'}
        description={
          confirm?.kind === 'ack'
            ? 'The event stays in the log but is marked as handled.'
            : `${confirm?.ip ?? ''} will be blocked for 24 hours. The visitor sees a generic 403 page.`
        }
        confirmLabel={confirm?.kind === 'ack' ? 'Acknowledge' : 'Block 24 hours'}
        tone={confirm?.kind === 'ack' ? 'secondary' : 'danger'}
        loading={working}
        onConfirm={runAction}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}
