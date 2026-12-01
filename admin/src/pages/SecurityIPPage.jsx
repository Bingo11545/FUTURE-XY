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
  Textarea,
  formatDate,
  timeAgo,
} from '@futurexy/shared';
import { adminService } from '../services/adminService.js';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useAuth } from '../app/providers/AuthProvider.jsx';
import { DURATIONS, STATUS_LABELS, STATUS_TONES, timeLeft } from '../utils/security.js';

const TABS = [
  { id: 'block', label: 'Blocked addresses' },
  { id: 'trust', label: 'Trusted addresses' },
];

const STATUS_FILTERS = [
  { value: 'active', label: 'Active' },
  { value: 'expired', label: 'Expired' },
  { value: 'removed', label: 'Removed' },
  { value: 'all', label: 'All statuses' },
];

const SOURCES = [
  { value: 'manual', label: 'Manual' },
  { value: 'auto', label: 'Automatic' },
];

const EMPTY_FORM = { value: '', duration: '24h', reason: '', note: '' };

export function SecurityIPPage() {
  usePageMeta('IP Management');

  const { admin } = useAuth();
  const canManage = (admin?.permissions ?? []).includes('security.blocks');

  const [tab, setTab] = useState('block');
  const [status, setStatus] = useState('active');
  const [source, setSource] = useState('');
  const [country, setCountry] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [working, setWorking] = useState(false);

  const params = useMemo(
    () => ({
      status,
      source: source || undefined,
      country: country || undefined,
      search: query || undefined,
      page,
      limit: 20,
    }),
    [status, source, country, query, page],
  );

  const rules = useApi(
    () =>
      (tab === 'block' ? adminService.security.blocks(params) : adminService.security.trusted(params)),
    [tab, params],
  );

  const items = rules.data?.data ?? [];
  const pagination = rules.data?.pagination;

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setFeedback('');
    setSaving(true);

    try {
      const payload = {
        value: form.value.trim(),
        reason: form.reason.trim(),
        note: form.note.trim(),
        ...(tab === 'block' ? { duration: form.duration } : {}),
      };
      if (tab === 'block') await adminService.security.block(payload);
      else await adminService.security.trust(payload);

      setFeedback(
        tab === 'block'
          ? `${payload.value} is now blocked.`
          : `${payload.value} is now trusted and never blocked automatically.`,
      );
      setForm(EMPTY_FORM);
      rules.reload();
    } catch (requestError) {
      const fieldError = (requestError.errors ?? [])[0];
      setError(fieldError ? `${fieldError.field}: ${fieldError.message}` : requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!confirm) return;
    setWorking(true);
    try {
      await adminService.security.removeRule(confirm.id, confirm.kind);
      setFeedback(confirm.kind === 'trust' ? 'Address removed from the trusted list.' : 'Address unblocked.');
      setConfirm(null);
      rules.reload();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setWorking(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">IP Management</h1>
          <p className="page-subtitle">
            Block addresses and CIDR ranges, trust known offices or monitors, and review the history.
          </p>
        </div>
      </div>

      {feedback ? <Alert tone="success">{feedback}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <div className="tabs" role="tablist" aria-label="IP lists">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`tabs__item${tab === item.id ? ' is-active' : ''}`}
            onClick={() => {
              setTab(item.id);
              setPage(1);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {canManage ? (
        <section className="panel">
          <div className="panel__head">
            <h2 className="panel__title">
              {tab === 'block' ? 'Block an address or range' : 'Trust an address or range'}
            </h2>
          </div>
          <form className="panel__body stack" onSubmit={submit}>
            <div className="security-form-grid">
              <Input
                id="value"
                label={tab === 'block' ? 'IP address or CIDR' : 'Address or CIDR to trust'}
                placeholder="203.0.113.7 or 203.0.113.0/24"
                required
                value={form.value}
                onChange={(event) => setForm((previous) => ({ ...previous, value: event.target.value }))}
                hint="IPv4 and IPv6 are supported. Ranges wider than /8 (IPv4) or /16 (IPv6) are refused."
              />
              {tab === 'block' ? (
                <Select
                  id="duration"
                  label="Duration"
                  options={DURATIONS}
                  value={form.duration}
                  onChange={(event) => setForm((previous) => ({ ...previous, duration: event.target.value }))}
                />
              ) : null}
              <Input
                id="reason"
                label="Reason"
                required
                placeholder={tab === 'block' ? 'Repeated injection attempts' : 'Office network'}
                value={form.reason}
                onChange={(event) => setForm((previous) => ({ ...previous, reason: event.target.value }))}
              />
              <Textarea
                id="note"
                label="Notes (optional)"
                rows={3}
                value={form.note}
                onChange={(event) => setForm((previous) => ({ ...previous, note: event.target.value }))}
              />
            </div>

            <div className="row">
              <Button type="submit" loading={saving} disabled={saving}>
                {tab === 'block' ? 'Block address' : 'Trust address'}
              </Button>
              <span className="form-note">
                {tab === 'block'
                  ? 'Blocked visitors see a generic 403 page with no rule details.'
                  : 'Trusted addresses bypass automatic blocks and can never be blocked by the detector.'}
              </span>
            </div>
          </form>
        </section>
      ) : (
        <Alert tone="warning">Your role can review the lists but cannot change them.</Alert>
      )}

      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">
            {tab === 'block' ? 'Blocked addresses' : 'Trusted addresses'}
          </h2>
          <span className="toolbar__meta">
            {pagination ? `${pagination.total} entries` : ''}
          </span>
        </div>

        <div className="panel__body filterbar">
          <Select
            id="rule-status"
            label="Status"
            options={STATUS_FILTERS}
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
            }}
          />
          {tab === 'block' ? (
            <Select
              id="rule-source"
              label="Source"
              placeholder="Any source"
              options={SOURCES}
              value={source}
              onChange={(event) => {
                setPage(1);
                setSource(event.target.value);
              }}
            />
          ) : null}
          <Input
            id="rule-country"
            label="Country"
            placeholder="US"
            maxLength={2}
            value={country}
            onChange={(event) => {
              setPage(1);
              setCountry(event.target.value.toUpperCase());
            }}
          />
          <form
            className="filterbar__search"
            onSubmit={(event) => {
              event.preventDefault();
              setPage(1);
              setQuery(search.trim());
            }}
          >
            <Input
              id="rule-search"
              label="Search"
              placeholder="Address, reason or note"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <Button type="submit" size="sm" variant="secondary">
              Search
            </Button>
          </form>
        </div>

        {rules.loading && !rules.data ? (
          <div className="panel__body">
            <Spinner label="Loading addresses…" />
          </div>
        ) : rules.error ? (
          <div className="panel__body">
            <Alert tone="error">{rules.error.message}</Alert>
          </div>
        ) : items.length === 0 ? (
          <p className="table__empty">
            {tab === 'block' ? 'No addresses match these filters.' : 'No trusted addresses yet.'}
          </p>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table security-table">
                <thead>
                  <tr>
                    <th>Address</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Expires</th>
                    <th>Added</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {items.map((rule) => (
                    <tr key={rule._id}>
                      <td data-label="Address">
                        <span className="mono table__strong">{rule.value}</span>
                        <div className="security-sub">
                          {rule.country || 'Unknown'} · {rule.source === 'auto' ? 'Automatic' : 'Manual'}
                        </div>
                      </td>
                      <td data-label="Reason">
                        {rule.reason || '—'}
                        {rule.note ? <div className="security-sub">{rule.note}</div> : null}
                      </td>
                      <td data-label="Status">
                        <Badge tone={STATUS_TONES[rule.status] ?? 'neutral'}>
                          {STATUS_LABELS[rule.status] ?? rule.status}
                        </Badge>
                        {rule.hitCount > 0 ? (
                          <div className="security-sub">{rule.hitCount} blocked requests</div>
                        ) : null}
                      </td>
                      <td data-label="Expires">
                        {rule.kind === 'trust' ? 'Never' : timeLeft(rule.expiresAt)}
                        <div className="security-sub">
                          {rule.expiresAt ? formatDate(rule.expiresAt) : ''}
                        </div>
                      </td>
                      <td data-label="Added">
                        <span title={formatDate(rule.createdAt)}>{timeAgo(rule.createdAt)}</span>
                        <div className="security-sub">{rule.createdByEmail || 'System'}</div>
                      </td>
                      <td data-label="Actions">
                        {canManage && rule.status === 'active' ? (
                          <Button
                            size="sm"
                            variant={rule.kind === 'trust' ? 'secondary' : 'danger'}
                            onClick={() => setConfirm({ id: rule._id, kind: rule.kind, value: rule.value })}
                          >
                            {rule.kind === 'trust' ? 'Remove' : 'Unblock'}
                          </Button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination && pagination.totalPages > 1 ? (
              <div className="panel__body" style={{ borderTop: '1px solid var(--color-border)' }}>
                <Pagination page={pagination.page} totalPages={pagination.totalPages} onChange={setPage} />
              </div>
            ) : null}
          </>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.kind === 'trust' ? 'Remove trusted address?' : 'Unblock this address?'}
        description={
          confirm?.kind === 'trust'
            ? `${confirm?.value ?? ''} will be subject to normal blocking rules again.`
            : `${confirm?.value ?? ''} will be able to reach the site immediately.`
        }
        confirmLabel={confirm?.kind === 'trust' ? 'Remove' : 'Unblock'}
        loading={working}
        onConfirm={remove}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}
