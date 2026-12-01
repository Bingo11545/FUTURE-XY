import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Modal,
  Pagination,
  Spinner,
  formatDate,
  formatNumber,
  timeAgo,
} from '@futurexy/shared';
import { adminService } from '../services/adminService.js';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useAuth } from '../app/providers/AuthProvider.jsx';
import { BarChart, DonutChart, HorizontalBars, TrendChart } from '../components/charts/Charts.jsx';
import {
  DEVICE_LABELS,
  RANGE_PRESETS,
  SOURCE_LABELS,
  countryName,
  formatDuration,
  locationLabel,
  locationSecondary,
} from '../utils/analytics.js';

const EMPTY_DETAIL = { open: false, loading: false, data: null, error: null };

function Stat({ label, value, note }) {
  return (
    <article className="stat">
      <div className="stat__label">{label}</div>
      <div className="stat__value">{value}</div>
      {note ? <p className="stat__note">{note}</p> : null}
    </article>
  );
}

export function AnalyticsPage() {
  usePageMeta('Visitors & Analytics');

  const { admin } = useAuth();
  const isOwner = admin?.role === 'owner';

  const [preset, setPreset] = useState('7d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [rangeQuery, setRangeQuery] = useState({ range: '7d' });

  const [page, setPage] = useState(1);
  const [country, setCountry] = useState('');
  const [device, setDevice] = useState('');
  const [activeOnly, setActiveOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');

  const [detail, setDetail] = useState(EMPTY_DETAIL);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const [blockFeedback, setBlockFeedback] = useState('');
  const canBlock = (admin?.permissions ?? []).includes('security.blocks');

  const overview = useApi(
    (signal) => adminService.analytics.overview(rangeQuery, { signal }).then((payload) => payload.data),
    [rangeQuery],
  );

  const visitorsRequest = useMemo(
    () => ({
      ...rangeQuery,
      page,
      limit: 10,
      country: country || undefined,
      device: device || undefined,
      status: activeOnly ? 'active' : undefined,
      search: query || undefined,
    }),
    [rangeQuery, page, country, device, activeOnly, query],
  );

  const visitors = useApi(
    (signal) => adminService.analytics.visitors(visitorsRequest, { signal }),
    [visitorsRequest],
  );

  useEffect(() => {
    setPage(1);
  }, [rangeQuery, country, device, activeOnly, query]);

  const { reload: reloadOverview } = overview;
  const { reload: reloadVisitors } = visitors;

  // Keeps "active now" honest without hammering the API.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        reloadOverview();
        reloadVisitors();
      }
    }, 60000);
    return () => window.clearInterval(timer);
  }, [reloadOverview, reloadVisitors]);

  const selectPreset = (key) => {
    setPreset(key);
    if (key !== 'custom') setRangeQuery({ range: key });
  };

  const applyCustom = () => {
    if (!customFrom || !customTo) return;
    setRangeQuery({ range: 'custom', from: customFrom, to: customTo });
  };

  const openVisitor = async (id) => {
    setDetail({ open: true, loading: true, data: null, error: null });
    try {
      const payload = await adminService.analytics.visitor(id);
      setDetail({ open: true, loading: false, data: payload.data, error: null });
    } catch (error) {
      setDetail({ open: true, loading: false, data: null, error });
    }
  };

  const blockCurrentVisitor = async () => {
    const ip = detail.data?.visitor?.ip;
    if (!ip) return;
    setBlockFeedback('');
    try {
      await adminService.security.blockVisitor({
        ip,
        duration: '24h',
        reason: 'Blocked from visitor analytics',
      });
      setBlockFeedback(`${ip} is now blocked for 24 hours.`);
    } catch (error) {
      setBlockFeedback(error.message);
    }
  };

  const downloadExport = async () => {
    setExporting(true);
    setExportError('');
    try {
      await adminService.analytics.exportCsv(rangeQuery);
    } catch (error) {
      setExportError(error.message);
    } finally {
      setExporting(false);
    }
  };

  const applySearch = (event) => {
    event.preventDefault();
    setPage(1);
    setQuery(search.trim());
  };

  const data = overview.data;
  const summary = data?.summary ?? {};
  const series = data?.series ?? [];
  const countryOptions = data?.countries ?? [];
  const rows = visitors.data?.data ?? [];
  const pagination = visitors.data?.pagination;
  const rangeLabel = RANGE_PRESETS.find((item) => item.key === preset)?.label ?? 'Selected range';

  return (
    <>
      <div>
        <h1 className="page-title">Visitors &amp; Analytics</h1>
        <p className="page-subtitle">
          First-party visitor activity collected by this website. Analytics runs only for visitors who
          allowed it; IP addresses are visible to signed-in administrators only.
        </p>
      </div>

      <section className="panel analytics-filters">
        <div className="panel__body">
          <div className="filters" role="group" aria-label="Date range">
            {RANGE_PRESETS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`filters__btn${preset === item.key ? ' is-active' : ''}`}
                aria-pressed={preset === item.key}
                onClick={() => selectPreset(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>

          {preset === 'custom' ? (
            <form
              className="analytics-filters__custom"
              onSubmit={(event) => {
                event.preventDefault();
                applyCustom();
              }}
            >
              <label className="sr-only" htmlFor="analytics-from">
                From date
              </label>
              <input
                id="analytics-from"
                className="ui-input"
                type="date"
                value={customFrom}
                max={customTo || undefined}
                onChange={(event) => setCustomFrom(event.target.value)}
              />
              <span aria-hidden="true">–</span>
              <label className="sr-only" htmlFor="analytics-to">
                To date
              </label>
              <input
                id="analytics-to"
                className="ui-input"
                type="date"
                value={customTo}
                min={customFrom || undefined}
                onChange={(event) => setCustomTo(event.target.value)}
              />
              <Button type="submit" size="sm" variant="secondary" disabled={!customFrom || !customTo}>
                Apply
              </Button>
            </form>
          ) : null}

          <div className="analytics-filters__actions">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                reloadOverview();
                reloadVisitors();
              }}
            >
              Refresh
            </Button>
            {isOwner ? (
              <Button size="sm" variant="secondary" onClick={downloadExport} loading={exporting}>
                Export CSV
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      {exportError ? <Alert tone="error">{exportError}</Alert> : null}

      {overview.error ? (
        <Alert tone="error" title="Analytics could not be loaded">
          {overview.error.message}{' '}
          <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={reloadOverview}>
            Try again
          </button>
        </Alert>
      ) : null}

      <div className="stats">
        <Stat label="Total visitors" value={formatNumber(summary.visitors)} note={`${rangeLabel} · sessions`} />
        <Stat label="Unique visitors" value={formatNumber(summary.uniqueVisitors)} note="Distinct networks" />
        <Stat label="Page views" value={formatNumber(summary.pageViews)} note={rangeLabel} />
        <Stat
          label="Active now"
          value={formatNumber(summary.activeNow)}
          note={`Seen in the last ${data?.settings?.sessionTimeoutMinutes ?? 30} min`}
        />
        <Stat label="Visitors today" value={formatNumber(summary.today)} note="Since 00:00 UTC" />
        <Stat label="This week" value={formatNumber(summary.week)} note="Rolling 7 days" />
        <Stat label="This month" value={formatNumber(summary.month)} note="Rolling 30 days" />
        <Stat
          label="Avg. session"
          value={formatDuration(summary.averageSessionSeconds ?? 0)}
          note="First to last activity"
        />
      </div>

      {overview.loading && !data ? (
        <Spinner label="Loading analytics…" />
      ) : (
        <>
          <div className="analytics-grid">
            <section className="panel analytics-grid__wide">
              <div className="panel__head">
                <h2 className="panel__title">Traffic over time</h2>
                <span className="toolbar__meta">{rangeLabel} · times in UTC</span>
              </div>
              <div className="panel__body">
                <TrendChart
                  data={series}
                  ariaLabel="Visitors and page views over the selected period"
                  series={[
                    { key: 'visitors', label: 'Visitors', color: '#38bdf8' },
                    { key: 'pageViews', label: 'Page views', color: '#22d3ee' },
                  ]}
                />
              </div>
            </section>

            <section className="panel">
              <div className="panel__head">
                <h2 className="panel__title">Daily visitor activity</h2>
              </div>
              <div className="panel__body">
                <BarChart
                  data={series}
                  valueKey="visitors"
                  ariaLabel="New visitor sessions per interval"
                  height={200}
                />
              </div>
            </section>

            <section className="panel">
              <div className="panel__head">
                <h2 className="panel__title">Traffic sources</h2>
              </div>
              <div className="panel__body">
                <DonutChart
                  items={data?.sources ?? []}
                  formatLabel={(value) => SOURCE_LABELS[value] ?? value}
                />
              </div>
            </section>

            <section className="panel">
              <div className="panel__head">
                <h2 className="panel__title">Top visited pages</h2>
              </div>
              <div className="panel__body">
                <HorizontalBars
                  items={data?.topPages ?? []}
                  labelKey="path"
                  valueKey="views"
                  secondaryKey="title"
                  emptyLabel="No page views recorded yet."
                />
              </div>
            </section>

            <section className="panel">
              <div className="panel__head">
                <h2 className="panel__title">Top countries</h2>
              </div>
              <div className="panel__body">
                <HorizontalBars
                  items={(data?.countries ?? []).map((item) => ({
                    ...item,
                    label: countryName(item.countryCode),
                  }))}
                  labelKey="label"
                  valueKey="count"
                  emptyLabel="No location data recorded yet."
                />
              </div>
            </section>

            <section className="panel analytics-grid__wide">
              <div className="panel__head">
                <h2 className="panel__title">Devices &amp; browsers</h2>
              </div>
              <div className="panel__body">
                <div className="analytics-split">
                  <div>
                    <h3 className="detail-section-title">Device type</h3>
                    <HorizontalBars
                      items={(data?.devices ?? []).map((item) => ({
                        ...item,
                        label: DEVICE_LABELS[item.device] ?? item.device,
                      }))}
                      labelKey="label"
                      valueKey="count"
                      emptyLabel="No sessions yet."
                    />
                  </div>
                  <div>
                    <h3 className="detail-section-title">Browsers</h3>
                    <HorizontalBars
                      items={data?.browsers ?? []}
                      labelKey="browser"
                      valueKey="count"
                      emptyLabel="No sessions yet."
                    />
                  </div>
                  <div>
                    <h3 className="detail-section-title">Operating systems</h3>
                    <HorizontalBars
                      items={data?.operatingSystems ?? []}
                      labelKey="os"
                      valueKey="count"
                      emptyLabel="No sessions yet."
                    />
                  </div>
                  <div>
                    <h3 className="detail-section-title">Referrers</h3>
                    <HorizontalBars
                      items={data?.referrers ?? []}
                      labelKey="host"
                      valueKey="count"
                      emptyLabel="No external referrers yet."
                    />
                  </div>
                </div>
              </div>
            </section>
          </div>

          <section className="panel">
            <div className="panel__head">
              <h2 className="panel__title">Visitor activity</h2>
              <span className="toolbar__meta">
                {pagination ? `${formatNumber(pagination.total)} sessions` : ''}
              </span>
            </div>

            <div className="panel__body">
              <form className="analytics-toolbar" onSubmit={applySearch}>
                <div className="ui-field analytics-toolbar__search">
                  <label className="sr-only" htmlFor="visitor-search">
                    Search visitors
                  </label>
                  <input
                    id="visitor-search"
                    className="ui-input"
                    type="search"
                    placeholder="Search IP, city or region"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </div>

                <label className="ui-field analytics-toolbar__select">
                  <span className="ui-field__label">Country</span>
                  <select
                    className="ui-select"
                    value={country}
                    onChange={(event) => setCountry(event.target.value)}
                  >
                    <option value="">All countries</option>
                    {countryOptions.map((item) => (
                      <option key={item.countryCode || 'unknown'} value={item.countryCode}>
                        {countryName(item.countryCode)} ({item.count})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="ui-field analytics-toolbar__select">
                  <span className="ui-field__label">Device</span>
                  <select className="ui-select" value={device} onChange={(event) => setDevice(event.target.value)}>
                    <option value="">All devices</option>
                    <option value="desktop">Desktop</option>
                    <option value="mobile">Mobile</option>
                    <option value="tablet">Tablet</option>
                  </select>
                </label>

                <label className="analytics-check">
                  <input
                    type="checkbox"
                    checked={activeOnly}
                    onChange={(event) => setActiveOnly(event.target.checked)}
                  />
                  Active only
                </label>

                <Button type="submit" size="sm" variant="secondary">
                  Search
                </Button>
              </form>
            </div>

            {visitors.error ? (
              <p className="table__empty">{visitors.error.message}</p>
            ) : visitors.loading && rows.length === 0 ? (
              <Spinner label="Loading visitors…" />
            ) : rows.length === 0 ? (
              <p className="table__empty">
                No visitor sessions match this view. Sessions appear here once visitors allow analytics
                on the public website.
              </p>
            ) : (
              <div className="table-wrap">
                <table className="table table--wide">
                  <thead>
                    <tr>
                      <th>IP address</th>
                      <th>Location</th>
                      <th>Device</th>
                      <th>Pages</th>
                      <th>Source</th>
                      <th>First visit</th>
                      <th>Last activity</th>
                      <th>Duration</th>
                      <th>Status</th>
                      <th aria-label="Actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((visitor) => (
                      <tr
                        key={visitor.id}
                        className="table__row--clickable"
                        onClick={() => openVisitor(visitor.id)}
                      >
                        <td>
                          <span className="table__strong mono">{visitor.ip || 'Anonymised'}</span>
                        </td>
                        <td>
                          {locationLabel(visitor)}
                          {locationSecondary(visitor) ? (
                            <div className="analytics-sub">{locationSecondary(visitor)}</div>
                          ) : null}
                        </td>
                        <td>
                          {DEVICE_LABELS[visitor.device] ?? visitor.device}
                          <div className="analytics-sub">
                            {visitor.browser} · {visitor.os}
                          </div>
                        </td>
                        <td>
                          <span className="mono">{visitor.entryPath}</span>
                          <div className="analytics-sub">
                            {visitor.pageViewCount === 1
                              ? '1 view'
                              : `${formatNumber(visitor.pageViewCount)} views`}
                            {' · '}
                            {visitor.pages.length}
                            {visitor.pages.length >= 6 ? '+' : ''}{' '}
                            {visitor.pages.length === 1 ? 'page' : 'pages'}
                          </div>
                        </td>
                        <td>
                          {SOURCE_LABELS[visitor.source] ?? visitor.source}
                          <div className="analytics-sub">{visitor.referrerHost || '—'}</div>
                        </td>
                        <td title={formatDate(visitor.firstSeenAt, { hour: '2-digit', minute: '2-digit' })}>
                          {timeAgo(visitor.firstSeenAt)}
                        </td>
                        <td title={formatDate(visitor.lastSeenAt, { hour: '2-digit', minute: '2-digit' })}>
                          {timeAgo(visitor.lastSeenAt)}
                        </td>
                        <td>{formatDuration(visitor.durationSeconds)}</td>
                        <td>
                          <Badge tone={visitor.status === 'active' ? 'success' : 'neutral'}>
                            {visitor.status === 'active' ? 'Active' : 'Ended'}
                          </Badge>
                        </td>
                        <td>
                          <div className="table__actions">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={(event) => {
                                event.stopPropagation();
                                openVisitor(visitor.id);
                              }}
                            >
                              Details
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
        </>
      )}

      <Modal
        open={detail.open}
        title="Visitor session"
        size={720}
        onClose={() => setDetail(EMPTY_DETAIL)}
        footer={
          <>
            {canBlock && detail.data?.visitor?.ip ? (
              <Button size="sm" variant="danger" onClick={blockCurrentVisitor}>
                Block this IP
              </Button>
            ) : null}
            <Button size="sm" variant="secondary" onClick={() => setDetail(EMPTY_DETAIL)}>
              Close
            </Button>
          </>
        }
      >
        {detail.loading ? (
          <Spinner label="Loading session…" />
        ) : detail.error ? (
          <Alert tone="error">{detail.error.message}</Alert>
        ) : detail.data ? (
          <>
            {blockFeedback ? <Alert tone="info">{blockFeedback}</Alert> : null}
            <dl className="detail-grid">
              <div>
                <dt>IP address</dt>
                <dd className="mono">{detail.data.visitor.ip || 'Anonymised (retention reached)'}</dd>
              </div>
              <div>
                <dt>Approximate location</dt>
                <dd>
                  {[detail.data.visitor.city, detail.data.visitor.region].filter(Boolean).join(', ') ||
                    'Unknown'}
                  <div className="analytics-sub">
                    {countryName(detail.data.visitor.countryCode)}
                    {detail.data.visitor.timezone ? ` · ${detail.data.visitor.timezone}` : ''}
                  </div>
                </dd>
              </div>
              <div>
                <dt>First visit</dt>
                <dd>{formatDate(detail.data.visitor.firstSeenAt, { hour: '2-digit', minute: '2-digit' })}</dd>
              </div>
              <div>
                <dt>Most recent</dt>
                <dd>{formatDate(detail.data.visitor.lastSeenAt, { hour: '2-digit', minute: '2-digit' })}</dd>
              </div>
              <div>
                <dt>Session duration</dt>
                <dd>{formatDuration(detail.data.visitor.durationSeconds)}</dd>
              </div>
              <div>
                <dt>Page views</dt>
                <dd>{formatNumber(detail.data.visitor.pageViewCount)}</dd>
              </div>
              <div>
                <dt>Source</dt>
                <dd>
                  {SOURCE_LABELS[detail.data.visitor.source] ?? detail.data.visitor.source}
                  <div className="analytics-sub">{detail.data.visitor.referrerHost || 'Direct visit'}</div>
                </dd>
              </div>
              <div>
                <dt>Device</dt>
                <dd>
                  {DEVICE_LABELS[detail.data.visitor.device] ?? detail.data.visitor.device}
                  <div className="analytics-sub">
                    {detail.data.visitor.browser} · {detail.data.visitor.os}
                  </div>
                </dd>
              </div>
              <div>
                <dt>Entry page</dt>
                <dd className="mono">{detail.data.visitor.entryPath}</dd>
              </div>
              <div>
                <dt>Last page</dt>
                <dd className="mono">{detail.data.visitor.exitPath}</dd>
              </div>
            </dl>

            <h3 className="detail-section-title">Page activity timeline</h3>
            {detail.data.timeline.length === 0 ? (
              <p className="table__empty">No page views were recorded for this session.</p>
            ) : (
              <ol className="timeline">
                {detail.data.timeline.map((item, index) => (
                  <li key={`${item.at}-${index}`}>
                    <span className="timeline__time">
                      {formatDate(item.at, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                    <span className="timeline__path mono">{item.path}</span>
                    {item.title ? <span className="timeline__title">{item.title}</span> : null}
                  </li>
                ))}
              </ol>
            )}
          </>
        ) : null}
      </Modal>
    </>
  );
}
