import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  Spinner,
  formatDate,
  timeAgo,
} from '@futurexy/shared';
import { adminService } from '../services/adminService.js';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useAuth } from '../app/providers/AuthProvider.jsx';

export function SecuritySessionsPage() {
  usePageMeta('Admin Sessions');

  const { admin } = useAuth();
  const canSeeAll = ['owner', 'admin'].includes(admin?.role);

  const [showAll, setShowAll] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [working, setWorking] = useState(false);
  const [feedback, setFeedback] = useState('');

  const sessions = useApi(
    () =>
      adminService.security
        .sessions(canSeeAll && showAll ? { all: 'true' } : {})
        .then((payload) => payload.data),
    [showAll, canSeeAll],
  );

  const items = sessions.data ?? [];

  const revoke = async () => {
    if (!confirm) return;
    setWorking(true);
    setFeedback('');
    try {
      if (confirm.kind === 'others') {
        const payload = await adminService.security.revokeOthers();
        setFeedback(`${payload.data.revoked} other session(s) signed out.`);
      } else {
        await adminService.security.revokeSession(confirm.id);
        setFeedback('Session revoked.');
      }
      setConfirm(null);
      sessions.reload();
    } catch (error) {
      setFeedback(error.message);
    } finally {
      setWorking(false);
    }
  };

  if (sessions.loading && !sessions.data) return <Spinner label="Loading sessions…" />;

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Admin Sessions</h1>
          <p className="page-subtitle">
            Every signed-in device, with the address and browser it is using. Tokens are never
            displayed because they only exist inside the HttpOnly cookie.
          </p>
        </div>
        <div className="row">
          <Button
            size="sm"
            variant="secondary"
            onClick={sessions.reload}
            loading={sessions.loading}
          >
            Refresh
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => setConfirm({ kind: 'others' })}
            disabled={items.filter((item) => !item.current).length === 0}
          >
            Sign out other devices
          </Button>
        </div>
      </div>

      {feedback ? <Alert tone="info">{feedback}</Alert> : null}
      {sessions.error ? <Alert tone="error">{sessions.error.message}</Alert> : null}

      {canSeeAll ? (
        <label className="check">
          <input
            type="checkbox"
            checked={showAll}
            onChange={(event) => setShowAll(event.target.checked)}
          />
          Show sessions for every administrator
        </label>
      ) : null}

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Active sessions</h2>
          <span className="toolbar__meta">{items.length} open</span>
        </div>

        {items.length === 0 ? (
          <p className="table__empty">No active sessions.</p>
        ) : (
          <div className="table-wrap">
            <table className="table security-table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Address</th>
                  <th>Signed in</th>
                  <th>Last activity</th>
                  <th>Expires</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {items.map((session) => (
                  <tr key={session.id}>
                    <td data-label="Device">
                      <span className="table__strong">
                        {session.browser} · {session.os}
                      </span>
                      <div className="security-sub">
                        {session.device} · {session.adminEmail}
                        {session.current ? ' · this device' : ''}
                      </div>
                    </td>
                    <td data-label="Address">
                      <span className="mono">{session.ip || 'Unknown'}</span>
                      <div className="security-sub">
                        {[session.city, session.country].filter(Boolean).join(', ') || 'Unknown'}
                      </div>
                    </td>
                    <td data-label="Signed in">
                      <span title={formatDate(session.createdAt)}>{timeAgo(session.createdAt)}</span>
                    </td>
                    <td data-label="Last activity">
                      <span title={formatDate(session.lastSeenAt)}>{timeAgo(session.lastSeenAt)}</span>
                    </td>
                    <td data-label="Expires">{formatDate(session.expiresAt)}</td>
                    <td data-label="Actions">
                      {session.current ? (
                        <Badge tone="success">Current</Badge>
                      ) : (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => setConfirm({ kind: 'one', id: session.id })}
                        >
                          Revoke
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.kind === 'others' ? 'Sign out every other device?' : 'Revoke this session?'}
        description={
          confirm?.kind === 'others'
            ? 'All other sessions are signed out immediately. This device stays signed in.'
            : 'That device is signed out immediately and must sign in again.'
        }
        confirmLabel={confirm?.kind === 'others' ? 'Sign out others' : 'Revoke'}
        loading={working}
        onConfirm={revoke}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}
