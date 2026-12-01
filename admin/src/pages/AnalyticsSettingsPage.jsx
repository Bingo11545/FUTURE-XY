import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  ConfirmDialog,
  Input,
  Spinner,
  Textarea,
  formatNumber,
} from '@futurexy/shared';
import { adminService } from '../services/adminService.js';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useAuth } from '../app/providers/AuthProvider.jsx';

export function AnalyticsSettingsPage() {
  usePageMeta('Analytics Settings');

  const { admin } = useAuth();
  const isOwner = admin?.role === 'owner';

  const { data, loading, error, reload } = useApi(
    () => adminService.analytics.settings.get().then((payload) => payload.data),
    [],
  );

  const [values, setValues] = useState(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const [confirmScope, setConfirmScope] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteMessage, setDeleteMessage] = useState('');

  useEffect(() => {
    if (!data) return;
    setValues({ ...data, excludedIpsText: (data.excludedIps ?? []).join('\n') });
  }, [data]);

  if (loading || !values) return <Spinner label="Loading analytics settings…" />;

  if (error) {
    return (
      <Alert tone="error" title="Analytics settings could not be loaded">
        {error.message}{' '}
        <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={reload}>
          Try again
        </button>
      </Alert>
    );
  }

  const update = (patch) => setValues((previous) => ({ ...previous, ...patch }));

  const save = async (event) => {
    event.preventDefault();
    setStatus('');
    setMessage('');
    setFieldErrors({});
    setSaving(true);

    const excludedIps = values.excludedIpsText
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean);

    try {
      const payload = await adminService.analytics.settings.update({
        enabled: values.enabled,
        consentRequired: values.consentRequired,
        sessionTimeoutMinutes: Number(values.sessionTimeoutMinutes),
        rawRetentionDays: Number(values.rawRetentionDays),
        ipRetentionDays: Number(values.ipRetentionDays),
        excludedIps,
      });
      setValues({ ...payload.data, excludedIpsText: (payload.data.excludedIps ?? []).join('\n') });
      setStatus('saved');
    } catch (requestError) {
      setStatus('error');
      setMessage(requestError.message);
      setFieldErrors(
        (requestError.errors ?? []).reduce((acc, item) => ({ ...acc, [item.field]: item.message }), {}),
      );
    } finally {
      setSaving(false);
    }
  };

  const removeData = async () => {
    if (!confirmScope) return;
    setDeleting(true);
    setDeleteMessage('');
    try {
      const payload = await adminService.analytics.deleteData(confirmScope);
      const { sessions, pageViews } = payload.data.deleted;
      setDeleteMessage(
        `Deleted ${formatNumber(sessions)} sessions and ${formatNumber(pageViews)} page views.`,
      );
      setConfirmScope(null);
      reload();
    } catch (requestError) {
      setDeleteMessage(requestError.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div>
        <h1 className="page-title">Analytics Settings</h1>
        <p className="page-subtitle">
          Control visitor tracking, retention and deletion. Changes apply immediately and are recorded
          in the audit log.
        </p>
      </div>

      {!isOwner ? (
        <Alert tone="warning">
          Only the account owner can change analytics settings. You can review the current values
          below.
        </Alert>
      ) : null}

      {status === 'saved' ? <Alert tone="success">Analytics settings saved.</Alert> : null}
      {status === 'error' ? (
        <Alert tone="error">{message || 'Check the highlighted fields and save again.'}</Alert>
      ) : null}

      <form className="stack" onSubmit={save}>
        <section className="panel">
          <div className="panel__head">
            <h2 className="panel__title">Tracking</h2>
            <span className="toolbar__meta">
              {formatNumber(values.counts?.sessions ?? 0)} sessions ·{' '}
              {formatNumber(values.counts?.pageViews ?? 0)} page views stored
            </span>
          </div>
          <div className="panel__body stack">
            <label className="check">
              <input
                type="checkbox"
                checked={values.enabled}
                disabled={!isOwner}
                onChange={(event) => update({ enabled: event.target.checked })}
              />
              Collect analytics on the public website
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={values.consentRequired}
                disabled={!isOwner}
                onChange={(event) => update({ consentRequired: event.target.checked })}
              />
              Require cookie consent before tracking
            </label>
            <p className="form-note">
              Leave consent required unless your legal review says otherwise. Visitors can always
              opt out from Cookie Settings, and Do Not Track is honoured automatically.
            </p>
          </div>
        </section>

        <section className="panel">
          <div className="panel__head">
            <h2 className="panel__title">Session and retention</h2>
          </div>
          <div className="panel__body">
            <div className="analytics-settings-grid">
              <Input
                id="sessionTimeoutMinutes"
                label="Active session timeout (minutes)"
                type="number"
                min={5}
                max={240}
                hint="Idle time before a visit is considered finished (5–240)."
                value={values.sessionTimeoutMinutes}
                disabled={!isOwner}
                error={fieldErrors.sessionTimeoutMinutes}
                onChange={(event) => update({ sessionTimeoutMinutes: event.target.value })}
              />
              <Input
                id="rawRetentionDays"
                label="Analytics retention (days)"
                type="number"
                min={7}
                max={365}
                hint="Page views and sessions are deleted after this many days (7–365)."
                value={values.rawRetentionDays}
                disabled={!isOwner}
                error={fieldErrors.rawRetentionDays}
                onChange={(event) => update({ rawRetentionDays: event.target.value })}
              />
              <Input
                id="ipRetentionDays"
                label="IP address retention (days)"
                type="number"
                min={1}
                max={365}
                hint="Raw IPs are removed after this period; the unique-visitor hash stays."
                value={values.ipRetentionDays}
                disabled={!isOwner}
                error={fieldErrors.ipRetentionDays}
                onChange={(event) => update({ ipRetentionDays: event.target.value })}
              />
              <div className="ui-field">
                <span className="ui-field__label">Environment defaults</span>
                <p className="form-note" style={{ marginTop: 8 }}>
                  These values seed a new database from <code>ANALYTICS_*</code> variables. Dashboard
                  values always win afterwards.
                </p>
              </div>
              <div className="span-2">
                <Textarea
                  id="excludedIps"
                  label="Excluded IP addresses"
                  rows={4}
                  hint="One address per line (up to 50). Visits from these addresses are never recorded — use it for the owner or office connection."
                  value={values.excludedIpsText}
                  disabled={!isOwner}
                  error={fieldErrors.excludedIps}
                  onChange={(event) => update({ excludedIpsText: event.target.value })}
                />
              </div>
            </div>
          </div>
        </section>

        {isOwner ? (
          <div className="row">
            <Button type="submit" loading={saving} disabled={saving}>
              Save settings
            </Button>
            <span className="form-note">All values are validated on the server before saving.</span>
          </div>
        ) : null}
      </form>

      <section className="panel danger-zone">
        <div className="panel__head">
          <h2 className="panel__title">Data deletion</h2>
        </div>
        <div className="panel__body stack">
          <p className="muted" style={{ fontSize: '0.875rem' }}>
            Removing records cannot be undone. Daily totals without identifiers are removed together
            with the raw records when you delete everything.
          </p>

          {deleteMessage ? <Alert tone="info">{deleteMessage}</Alert> : null}

          <div className="row">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={!isOwner || deleting}
              onClick={() => setConfirmScope('expired')}
            >
              Delete records past retention
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              disabled={!isOwner || deleting}
              onClick={() => setConfirmScope('all')}
            >
              Delete all analytics data
            </Button>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(confirmScope)}
        title={confirmScope === 'all' ? 'Delete all analytics data?' : 'Delete expired records?'}
        description={
          confirmScope === 'all'
            ? 'Every visitor session, page view and daily total will be permanently removed. Reports will start from zero.'
            : 'Sessions and page views older than the configured retention period will be permanently removed.'
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={removeData}
        onCancel={() => setConfirmScope(null)}
      />
    </>
  );
}
