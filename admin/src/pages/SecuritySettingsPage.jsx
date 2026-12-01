import { useEffect, useState } from 'react';
import { Alert, Button, Input, Spinner, Textarea } from '@futurexy/shared';
import { adminService } from '../services/adminService.js';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useAuth } from '../app/providers/AuthProvider.jsx';

export function SecuritySettingsPage() {
  usePageMeta('Security Settings');

  const { admin } = useAuth();
  const isOwner = admin?.role === 'owner';

  const { data, loading, error, reload } = useApi(
    () => adminService.security.settings.get().then((payload) => payload.data),
    [],
  );

  const [values, setValues] = useState(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [audit, setAudit] = useState(null);
  const [auditBusy, setAuditBusy] = useState(false);

  useEffect(() => {
    if (!data) return;
    setValues({
      ...data,
      trustedCidrsText: (data.trustedCidrs ?? []).join('\n'),
      allowlistedPathsText: (data.allowlistedPaths ?? []).join('\n'),
    });
  }, [data]);

  if (loading || !values) return <Spinner label="Loading security settings…" />;

  if (error) {
    return (
      <Alert tone="error" title="Security settings could not be loaded">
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
    setSaving(true);
    setStatus('');
    setFieldErrors({});

    try {
      const payload = await adminService.security.settings.update({
        ipBlockingEnabled: values.ipBlockingEnabled,
        autoBlockEnabled: values.autoBlockEnabled,
        autoBlockThreshold: Number(values.autoBlockThreshold),
        autoBlockWindowMinutes: Number(values.autoBlockWindowMinutes),
        autoBlockMinutes: Number(values.autoBlockMinutes),
        autoBlockEscalationCount: Number(values.autoBlockEscalationCount),
        failedLoginThreshold: Number(values.failedLoginThreshold),
        loginLockMinutes: Number(values.loginLockMinutes),
        loginRateLimit: Number(values.loginRateLimit),
        progressiveDelayEnabled: values.progressiveDelayEnabled,
        generalRateLimit: Number(values.generalRateLimit),
        uploadRateLimit: Number(values.uploadRateLimit),
        requestTimeoutSeconds: Number(values.requestTimeoutSeconds),
        maxUrlLength: Number(values.maxUrlLength),
        sessionHours: Number(values.sessionHours),
        adminSessionIdleMinutes: Number(values.adminSessionIdleMinutes),
        securityAlertsEnabled: values.securityAlertsEnabled,
        monitorPublicTraffic: values.monitorPublicTraffic,
        botProtectionEnabled: values.botProtectionEnabled,
        trustedCidrs: values.trustedCidrsText.split('\n').map((item) => item.trim()).filter(Boolean),
        allowlistedPaths: values.allowlistedPathsText.split('\n').map((item) => item.trim()).filter(Boolean),
      });
      setValues({
        ...payload.data,
        trustedCidrsText: (payload.data.trustedCidrs ?? []).join('\n'),
        allowlistedPathsText: (payload.data.allowlistedPaths ?? []).join('\n'),
      });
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

  const verifyAudit = async () => {
    setAuditBusy(true);
    try {
      const payload = await adminService.security.verifyAudit(500);
      setAudit(payload.data);
    } catch (requestError) {
      setAudit({ ok: false, error: requestError.message });
    } finally {
      setAuditBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Security Settings</h1>
          <p className="page-subtitle">
            Thresholds, durations and toggles for the firewall, detection and admin sessions.
          </p>
        </div>
      </div>

      {!isOwner ? (
        <Alert tone="warning">
          Only the account owner can change the security configuration. Current values are shown
          read-only.
        </Alert>
      ) : null}
      {status === 'saved' ? <Alert tone="success">Security settings saved.</Alert> : null}
      {status === 'error' ? (
        <Alert tone="error">{message || 'Check the highlighted fields and save again.'}</Alert>
      ) : null}

      <form className="stack" onSubmit={save}>
        <section className="panel">
          <div className="panel__head">
            <h2 className="panel__title">IP blocking and detection</h2>
          </div>
          <div className="panel__body stack">
            <label className="check">
              <input
                type="checkbox"
                checked={values.ipBlockingEnabled}
                disabled={!isOwner}
                onChange={(event) => update({ ipBlockingEnabled: event.target.checked })}
              />
              Enforce IP blocks (requests from blocked addresses are refused immediately)
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={values.autoBlockEnabled}
                disabled={!isOwner}
                onChange={(event) => update({ autoBlockEnabled: event.target.checked })}
              />
              Block abusive addresses automatically
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={values.botProtectionEnabled}
                disabled={!isOwner}
                onChange={(event) => update({ botProtectionEnabled: event.target.checked })}
              />
              Detect scanners and automated clients
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={values.monitorPublicTraffic}
                disabled={!isOwner}
                onChange={(event) => update({ monitorPublicTraffic: event.target.checked })}
              />
              Monitor public website traffic for suspicious patterns
            </label>

            <div className="security-form-grid">
              <Input
                id="autoBlockThreshold"
                label="Detections before an automatic block"
                type="number"
                min={3}
                max={200}
                value={values.autoBlockThreshold}
                disabled={!isOwner}
                error={fieldErrors.autoBlockThreshold}
                onChange={(event) => update({ autoBlockThreshold: event.target.value })}
              />
              <Input
                id="autoBlockWindowMinutes"
                label="Detection window (minutes)"
                type="number"
                min={5}
                max={1440}
                value={values.autoBlockWindowMinutes}
                disabled={!isOwner}
                error={fieldErrors.autoBlockWindowMinutes}
                onChange={(event) => update({ autoBlockWindowMinutes: event.target.value })}
              />
              <Input
                id="autoBlockMinutes"
                label="Automatic block duration (minutes)"
                type="number"
                min={5}
                max={1440}
                value={values.autoBlockMinutes}
                disabled={!isOwner}
                error={fieldErrors.autoBlockMinutes}
                onChange={(event) => update({ autoBlockMinutes: event.target.value })}
              />
              <Input
                id="autoBlockEscalationCount"
                label="Auto-blocks before escalation"
                type="number"
                min={2}
                max={20}
                value={values.autoBlockEscalationCount}
                disabled={!isOwner}
                error={fieldErrors.autoBlockEscalationCount}
                onChange={(event) => update({ autoBlockEscalationCount: event.target.value })}
              />
            </div>
            <p className="form-note">
              Automatic blocks are always temporary and never apply to loopback, private networks
              or trusted addresses.
            </p>
          </div>
        </section>

        <section className="panel">
          <div className="panel__head">
            <h2 className="panel__title">Sign-in protection</h2>
          </div>
          <div className="panel__body">
            <div className="security-form-grid">
              <Input
                id="failedLoginThreshold"
                label="Failed attempts before lockout"
                type="number"
                min={3}
                max={20}
                value={values.failedLoginThreshold}
                disabled={!isOwner}
                error={fieldErrors.failedLoginThreshold}
                onChange={(event) => update({ failedLoginThreshold: event.target.value })}
              />
              <Input
                id="loginLockMinutes"
                label="Lockout duration (minutes)"
                type="number"
                min={5}
                max={1440}
                value={values.loginLockMinutes}
                disabled={!isOwner}
                error={fieldErrors.loginLockMinutes}
                onChange={(event) => update({ loginLockMinutes: event.target.value })}
              />
              <Input
                id="loginRateLimit"
                label="Sign-in attempts per IP (15 min)"
                type="number"
                min={5}
                max={100}
                value={values.loginRateLimit}
                disabled={!isOwner}
                error={fieldErrors.loginRateLimit}
                onChange={(event) => update({ loginRateLimit: event.target.value })}
              />
              <div className="ui-field">
                <span className="ui-field__label">Progressive delay</span>
                <label className="check" style={{ marginTop: 8 }}>
                  <input
                    type="checkbox"
                    checked={values.progressiveDelayEnabled}
                    disabled={!isOwner}
                    onChange={(event) => update({ progressiveDelayEnabled: event.target.checked })}
                  />
                  Slow repeated failed sign-ins
                </label>
              </div>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel__head">
            <h2 className="panel__title">Traffic and sessions</h2>
          </div>
          <div className="panel__body">
            <div className="security-form-grid">
              <Input
                id="generalRateLimit"
                label="API requests per IP (15 min)"
                type="number"
                min={60}
                max={2000}
                value={values.generalRateLimit}
                disabled={!isOwner}
                error={fieldErrors.generalRateLimit}
                onChange={(event) => update({ generalRateLimit: event.target.value })}
              />
              <Input
                id="requestTimeoutSeconds"
                label="Request timeout (seconds)"
                type="number"
                min={5}
                max={120}
                value={values.requestTimeoutSeconds}
                disabled={!isOwner}
                error={fieldErrors.requestTimeoutSeconds}
                onChange={(event) => update({ requestTimeoutSeconds: event.target.value })}
              />
              <Input
                id="maxUrlLength"
                label="Maximum URL length"
                type="number"
                min={128}
                max={2048}
                value={values.maxUrlLength}
                disabled={!isOwner}
                error={fieldErrors.maxUrlLength}
                onChange={(event) => update({ maxUrlLength: event.target.value })}
              />
              <Input
                id="sessionHours"
                label="Admin session lifetime (hours)"
                type="number"
                min={1}
                max={168}
                value={values.sessionHours}
                disabled={!isOwner}
                error={fieldErrors.sessionHours}
                onChange={(event) => update({ sessionHours: event.target.value })}
              />
              <Input
                id="adminSessionIdleMinutes"
                label="Idle timeout (minutes)"
                type="number"
                min={15}
                max={1440}
                value={values.adminSessionIdleMinutes}
                disabled={!isOwner}
                error={fieldErrors.adminSessionIdleMinutes}
                onChange={(event) => update({ adminSessionIdleMinutes: event.target.value })}
              />
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel__head">
            <h2 className="panel__title">Trusted networks and exceptions</h2>
          </div>
          <div className="panel__body stack">
            <Textarea
              id="trustedCidrs"
              label="Trusted IPs and CIDRs"
              rows={4}
              hint="One per line. These are never blocked automatically — add office networks and uptime monitors here."
              value={values.trustedCidrsText}
              disabled={!isOwner}
              error={fieldErrors.trustedCidrs}
              onChange={(event) => update({ trustedCidrsText: event.target.value })}
            />
            <Textarea
              id="allowlistedPaths"
              label="Allowlisted paths"
              rows={3}
              hint="One per line, starting with /. Reserved for future detector exceptions."
              value={values.allowlistedPathsText}
              disabled={!isOwner}
              error={fieldErrors.allowlistedPaths}
              onChange={(event) => update({ allowlistedPathsText: event.target.value })}
            />
            <label className="check">
              <input
                type="checkbox"
                checked={values.securityAlertsEnabled}
                disabled={!isOwner}
                onChange={(event) => update({ securityAlertsEnabled: event.target.checked })}
              />
              Highlight security alerts in the dashboard
            </label>
          </div>
        </section>

        {isOwner ? (
          <div className="row">
            <Button type="submit" loading={saving} disabled={saving}>
              Save security settings
            </Button>
            <span className="form-note">Every value is validated on the server.</span>
          </div>
        ) : null}
      </form>

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Audit integrity</h2>
          <Button size="sm" variant="secondary" onClick={verifyAudit} loading={auditBusy}>
            Verify hash chain
          </Button>
        </div>
        <div className="panel__body stack">
          <p className="form-note">
            Audit entries are chained with SHA-256. Editing or deleting a record breaks the chain
            and is reported here.
          </p>
          {audit ? (
            <Alert tone={audit.ok ? 'success' : 'error'}>
              {audit.error
                ? audit.error
                : audit.ok
                  ? `Chain intact across the last ${audit.checked} entries.`
                  : `Chain broken at entry ${audit.broken?.id} (${audit.broken?.reason}).`}
            </Alert>
          ) : null}
        </div>
      </section>
    </>
  );
}
