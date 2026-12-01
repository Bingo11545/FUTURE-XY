import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { escapeRegex } from '@futurexy/shared/server';
import { env } from '../../config/env.js';
import { AnalyticsVisitorModel } from '../../models/AnalyticsVisitor.js';
import { AnalyticsPageViewModel } from '../../models/AnalyticsPageView.js';
import { AnalyticsDailyModel } from '../../models/AnalyticsDaily.js';
import { AnalyticsSettingsModel } from '../../models/AnalyticsSettings.js';
import { ApiError } from '../../utils/ApiError.js';
import { recordAudit } from '../../utils/audit.js';
import { parseUserAgent } from '../../utils/userAgent.js';
import {
  csvCell,
  dayKey,
  eachDay,
  eachHour,
  formatDayLabel,
  hashIp,
  isLoopbackIp,
  isValidIp,
  normalizeIp,
  readGeoHeaders,
  resolveRange,
  sanitizePath,
  sanitizeReferrer,
  sanitizeTitle,
  secondsBetween,
  startOfUtcDay,
} from '../../utils/analytics.js';

const DAY = 24 * 60 * 60 * 1000;
const MAX_PAGE_VIEWS_PER_SESSION = 500;
const DAILY_RETENTION_DAYS = 730;
const DUPLICATE_WINDOW_MS = 4000;
const EXPORT_MAX_ROWS = 5000;

/* Settings ----------------------------------------------------------- */

/**
 * Reads the singleton settings document, creating it from environment defaults
 * on first use. `$setOnInsert` means concurrent first requests cannot reset
 * values that an owner already saved.
 */
export async function getSettings() {
  const doc = await AnalyticsSettingsModel.findOneAndUpdate(
    { key: 'analytics' },
    {
      $setOnInsert: {
        key: 'analytics',
        enabled: env.analytics.enabled,
        consentRequired: env.analytics.consentRequired,
        sessionTimeoutMinutes: env.analytics.sessionTimeoutMinutes,
        rawRetentionDays: env.analytics.rawRetentionDays,
        ipRetentionDays: env.analytics.ipRetentionDays,
        excludedIps: [],
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean();

  return doc;
}

/** Public, non-sensitive configuration used by the website consent banner. */
export async function getPublicConfig() {
  const settings = await getSettings();

  return {
    enabled: settings.enabled !== false,
    consentRequired: settings.consentRequired !== false,
    sessionTimeoutMinutes: settings.sessionTimeoutMinutes,
    retentionDays: settings.rawRetentionDays,
    ipRetentionDays: settings.ipRetentionDays,
  };
}

function readBoundedInt(value, min, max, field, fallback, errors) {
  if (value === undefined || value === null || value === '') return fallback;
  const parsed = Number.parseInt(String(value), 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    errors.push({ field, message: `Enter a number between ${min} and ${max}` });
    return fallback;
  }
  return parsed;
}

export async function getAdminSettings() {
  const settings = await getSettings();
  const [sessions, pageViews] = await Promise.all([
    AnalyticsVisitorModel.estimatedDocumentCount(),
    AnalyticsPageViewModel.estimatedDocumentCount(),
  ]);

  return {
    enabled: settings.enabled !== false,
    consentRequired: settings.consentRequired !== false,
    sessionTimeoutMinutes: settings.sessionTimeoutMinutes,
    rawRetentionDays: settings.rawRetentionDays,
    ipRetentionDays: settings.ipRetentionDays,
    excludedIps: settings.excludedIps ?? [],
    updatedBy: settings.updatedBy ?? '',
    updatedAt: settings.updatedAt ?? null,
    counts: { sessions, pageViews },
  };
}

export async function updateSettings(payload = {}, admin) {
  const settings = await getSettings();
  const errors = [];

  const next = {
    enabled: payload.enabled === undefined ? settings.enabled !== false : payload.enabled === true,
    consentRequired:
      payload.consentRequired === undefined ? settings.consentRequired !== false : payload.consentRequired === true,
    sessionTimeoutMinutes: readBoundedInt(
      payload.sessionTimeoutMinutes,
      5,
      240,
      'sessionTimeoutMinutes',
      settings.sessionTimeoutMinutes,
      errors,
    ),
    rawRetentionDays: readBoundedInt(
      payload.rawRetentionDays,
      7,
      365,
      'rawRetentionDays',
      settings.rawRetentionDays,
      errors,
    ),
    ipRetentionDays: readBoundedInt(
      payload.ipRetentionDays,
      1,
      365,
      'ipRetentionDays',
      settings.ipRetentionDays,
      errors,
    ),
  };

  if (next.ipRetentionDays > next.rawRetentionDays) {
    errors.push({
      field: 'ipRetentionDays',
      message: 'IP retention cannot be longer than the analytics retention period',
    });
  }

  const rawList = Array.isArray(payload.excludedIps) ? payload.excludedIps : settings.excludedIps ?? [];
  const excludedIps = [...new Set(rawList.map((item) => String(item ?? '').trim()).filter(Boolean))];

  if (excludedIps.length > 50) {
    errors.push({ field: 'excludedIps', message: 'At most 50 addresses can be excluded' });
  }

  const invalidIp = excludedIps.find((item) => !isValidIp(item));
  if (invalidIp) {
    errors.push({ field: 'excludedIps', message: `“${invalidIp.slice(0, 45)}” is not a valid IP address` });
  }

  if (errors.length > 0) throw ApiError.validation('Validation failed', errors);

  await AnalyticsSettingsModel.findOneAndUpdate(
    { key: 'analytics' },
    { $set: { ...next, excludedIps, updatedBy: admin?.email ?? '' } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  return getAdminSettings();
}

/* Collection --------------------------------------------------------- */

/**
 * Records one page view. Called only for requests that passed the public
 * consent gate; bots, loopback addresses and excluded IPs are dropped here so a
 * forged request from a private network cannot pollute reports.
 */
export async function track({ req, payload = {} }) {
  const settings = await getSettings();
  if (settings.enabled === false) return { tracked: false, reason: 'disabled' };

  const path = sanitizePath(payload.path);
  if (!path) {
    throw ApiError.validation('Validation failed', [{ field: 'path', message: 'Enter a site path' }]);
  }

  const ip = normalizeIp(req.ip);
  if (!ip || isLoopbackIp(ip)) return { tracked: false, reason: 'local' };
  if ((settings.excludedIps ?? []).includes(ip)) return { tracked: false, reason: 'excluded' };

  const agent = parseUserAgent(req.get('user-agent'));
  if (agent.isBot) return { tracked: false, reason: 'automated' };

  const now = new Date();
  const timeoutMs = Math.max(1, settings.sessionTimeoutMinutes) * 60 * 1000;
  const purgeAt = new Date(now.getTime() + Math.max(1, settings.rawRetentionDays) * DAY);
  const requestedId =
    typeof payload.sessionId === 'string' && /^[a-f0-9]{32}$/.test(payload.sessionId) ? payload.sessionId : '';

  let visitor = requestedId ? await AnalyticsVisitorModel.findOne({ sessionId: requestedId }) : null;
  let started = false;

  // An idle session is finished; the next page view begins a fresh one.
  if (visitor && now.getTime() - new Date(visitor.lastSeenAt).getTime() > timeoutMs) visitor = null;

  // React StrictMode and fast re-renders must not double count the same view.
  if (visitor && visitor.exitPath === path && now.getTime() - new Date(visitor.lastSeenAt).getTime() < DUPLICATE_WINDOW_MS) {
    await AnalyticsVisitorModel.updateOne({ _id: visitor._id }, { $set: { lastSeenAt: now } });
    return { sessionId: visitor.sessionId, tracked: false, reason: 'duplicate' };
  }

  const title = sanitizeTitle(payload.title);

  if (!visitor) {
    const geo = readGeoHeaders(req);
    const referrer = sanitizeReferrer(payload.referrer ?? req.get('referer'));

    visitor = await AnalyticsVisitorModel.create({
      sessionId: randomBytes(16).toString('hex'),
      ip,
      ipHash: hashIp(ip),
      countryCode: geo.countryCode,
      region: geo.region,
      city: geo.city,
      timezone: geo.timezone,
      device: agent.device,
      browser: agent.browser,
      os: agent.os,
      referrerHost: referrer.referrerHost,
      source: referrer.source,
      entryPath: path,
      exitPath: path,
      pages: [path],
      pageViewCount: 1,
      firstSeenAt: now,
      lastSeenAt: now,
      purgeAt,
    });
    started = true;
  } else {
    if ((visitor.pageViewCount ?? 0) >= MAX_PAGE_VIEWS_PER_SESSION) {
      return { sessionId: visitor.sessionId, tracked: false, reason: 'limit' };
    }

    const update = {
      $set: { lastSeenAt: now, exitPath: path, purgeAt },
      $inc: { pageViewCount: 1 },
    };

    const lastPage = visitor.pages?.[visitor.pages.length - 1];
    if (lastPage !== path) update.$push = { pages: { $each: [path], $slice: -30 } };

    visitor = await AnalyticsVisitorModel.findByIdAndUpdate(visitor._id, update, { new: true });
  }

  await Promise.all([
    AnalyticsPageViewModel.create({
      visitor: visitor._id,
      sessionId: visitor.sessionId,
      path,
      title,
      device: visitor.device,
      browser: visitor.browser,
      os: visitor.os,
      countryCode: visitor.countryCode,
      source: visitor.source,
      occurredAt: now,
      purgeAt,
    }),
    AnalyticsDailyModel.updateOne(
      { date: dayKey(now) },
      {
        $inc: { pageViews: 1, sessions: started ? 1 : 0 },
        $setOnInsert: { expiresAt: new Date(now.getTime() + DAILY_RETENTION_DAYS * DAY) },
      },
      { upsert: true },
    ),
  ]);

  return { sessionId: visitor.sessionId, tracked: true };
}

/* Reporting ---------------------------------------------------------- */

async function getSeries(range) {
  if (range.bucket === 'hour') {
    const [viewRows, sessionRows] = await Promise.all([
      AnalyticsPageViewModel.aggregate([
        { $match: { occurredAt: { $gte: range.from, $lte: range.to } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%dT%H:00', date: '$occurredAt', timezone: 'UTC' } },
            count: { $sum: 1 },
          },
        },
      ]),
      AnalyticsVisitorModel.aggregate([
        { $match: { firstSeenAt: { $gte: range.from, $lte: range.to } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%dT%H:00', date: '$firstSeenAt', timezone: 'UTC' } },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const views = new Map(viewRows.map((row) => [row._id, row.count]));
    const sessions = new Map(sessionRows.map((row) => [row._id, row.count]));

    return eachHour(range.from, range.to).map((key) => ({
      key,
      label: `${key.slice(11, 13)}:00`,
      visitors: sessions.get(key) ?? 0,
      pageViews: views.get(key) ?? 0,
    }));
  }

  const days = eachDay(range.from, range.to);
  const rollups = await AnalyticsDailyModel.find({ date: { $in: days } }).lean();
  const byDate = new Map(rollups.map((row) => [row.date, row]));

  return days.map((date) => ({
    key: date,
    label: formatDayLabel(date),
    visitors: byDate.get(date)?.sessions ?? 0,
    pageViews: byDate.get(date)?.pageViews ?? 0,
  }));
}

function activeFrom(settings) {
  return new Date(Date.now() - Math.max(1, settings.sessionTimeoutMinutes) * 60 * 1000);
}

export async function getOverview(query = {}) {
  const range = resolveRange(query);
  const settings = await getSettings();
  const activeSince = activeFrom(settings);

  const todayStart = startOfUtcDay();
  const weekStart = new Date(todayStart.getTime() - 6 * DAY);
  const monthStart = new Date(todayStart.getTime() - 29 * DAY);
  const rangeMatch = { firstSeenAt: { $gte: range.from, $lte: range.to } };

  const [
    visitors,
    uniqueHashes,
    pageViews,
    activeNow,
    today,
    week,
    month,
    durationAgg,
    topPages,
    sources,
    referrers,
    devices,
    browsers,
    operatingSystems,
    countries,
    series,
  ] = await Promise.all([
    AnalyticsVisitorModel.countDocuments(rangeMatch),
    AnalyticsVisitorModel.distinct('ipHash', rangeMatch),
    AnalyticsPageViewModel.countDocuments({ occurredAt: { $gte: range.from, $lte: range.to } }),
    AnalyticsVisitorModel.countDocuments({ lastSeenAt: { $gte: activeSince } }),
    AnalyticsVisitorModel.countDocuments({ firstSeenAt: { $gte: todayStart } }),
    AnalyticsVisitorModel.countDocuments({ firstSeenAt: { $gte: weekStart } }),
    AnalyticsVisitorModel.countDocuments({ firstSeenAt: { $gte: monthStart } }),
    AnalyticsVisitorModel.aggregate([
      { $match: rangeMatch },
      { $project: { duration: { $subtract: ['$lastSeenAt', '$firstSeenAt'] } } },
      { $group: { _id: null, average: { $avg: '$duration' } } },
    ]),
    AnalyticsPageViewModel.aggregate([
      { $match: { occurredAt: { $gte: range.from, $lte: range.to } } },
      {
        $group: {
          _id: '$path',
          views: { $sum: 1 },
          title: { $last: '$title' },
          audiences: { $addToSet: '$sessionId' },
        },
      },
      { $project: { path: '$_id', views: 1, title: 1, visitors: { $size: '$audiences' } } },
      { $sort: { views: -1 } },
      { $limit: 8 },
    ]),
    AnalyticsVisitorModel.aggregate([
      { $match: rangeMatch },
      { $group: { _id: '$source', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
    AnalyticsVisitorModel.aggregate([
      { $match: { ...rangeMatch, referrerHost: { $ne: '' } } },
      { $group: { _id: '$referrerHost', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
    AnalyticsVisitorModel.aggregate([
      { $match: rangeMatch },
      { $group: { _id: '$device', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    AnalyticsVisitorModel.aggregate([
      { $match: rangeMatch },
      { $group: { _id: '$browser', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 6 },
    ]),
    AnalyticsVisitorModel.aggregate([
      { $match: rangeMatch },
      { $group: { _id: '$os', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 6 },
    ]),
    AnalyticsVisitorModel.aggregate([
      { $match: rangeMatch },
      { $group: { _id: '$countryCode', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
    getSeries(range),
  ]);

  const averageMs = durationAgg[0]?.average ?? 0;

  return {
    range: { key: range.key, from: range.from, to: range.to, bucket: range.bucket, days: range.days },
    summary: {
      visitors,
      uniqueVisitors: uniqueHashes.length,
      pageViews,
      activeNow,
      today,
      week,
      month,
      averageSessionSeconds: Math.round((averageMs || 0) / 1000),
    },
    series,
    topPages,
    sources: sources.map((row) => ({ source: row._id || 'direct', count: row.count })),
    referrers: referrers.map((row) => ({ host: row._id, count: row.count })),
    devices: devices.map((row) => ({ device: row._id || 'desktop', count: row.count })),
    browsers: browsers.map((row) => ({ browser: row._id || 'Other', count: row.count })),
    operatingSystems: operatingSystems.map((row) => ({ os: row._id || 'Other', count: row.count })),
    countries: countries.map((row) => ({ countryCode: row._id || '', count: row.count })),
    settings: { sessionTimeoutMinutes: settings.sessionTimeoutMinutes, timezone: 'UTC' },
  };
}

function toVisitorRow(doc, activeSince) {
  return {
    id: String(doc._id),
    ip: doc.ip || '',
    countryCode: doc.countryCode || '',
    region: doc.region || '',
    city: doc.city || '',
    timezone: doc.timezone || '',
    device: doc.device || 'desktop',
    browser: doc.browser || 'Other',
    os: doc.os || 'Other',
    source: doc.source || 'direct',
    referrerHost: doc.referrerHost || '',
    entryPath: doc.entryPath || '/',
    exitPath: doc.exitPath || '/',
    pages: (doc.pages ?? []).slice(-6),
    pageViewCount: doc.pageViewCount ?? 0,
    firstSeenAt: doc.firstSeenAt,
    lastSeenAt: doc.lastSeenAt,
    durationSeconds: secondsBetween(doc.firstSeenAt, doc.lastSeenAt),
    status: new Date(doc.lastSeenAt) >= activeSince ? 'active' : 'inactive',
  };
}

const DEVICES = ['desktop', 'mobile', 'tablet'];

export async function listVisitors(query = {}) {
  const range = resolveRange(query);
  const settings = await getSettings();
  const activeSince = activeFrom(settings);

  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 20));

  const filter = { firstSeenAt: { $gte: range.from, $lte: range.to } };

  if (typeof query.country === 'string' && /^[A-Za-z0-9]{2}$/.test(query.country)) {
    filter.countryCode = query.country.toUpperCase();
  }

  if (typeof query.device === 'string' && DEVICES.includes(query.device)) {
    filter.device = query.device;
  }

  if (query.status === 'active') {
    filter.lastSeenAt = { $gte: activeSince };
  }

  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 60) : '';
  if (search) {
    const pattern = escapeRegex(search);
    filter.$or = [
      { ip: { $regex: pattern, $options: 'i' } },
      { city: { $regex: pattern, $options: 'i' } },
      { region: { $regex: pattern, $options: 'i' } },
    ];
  }

  const sort =
    query.sort === 'first' ? { firstSeenAt: -1 } : query.sort === 'views' ? { pageViewCount: -1 } : { lastSeenAt: -1 };

  const [items, total] = await Promise.all([
    AnalyticsVisitorModel.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    AnalyticsVisitorModel.countDocuments(filter),
  ]);

  return {
    items: items.map((doc) => toVisitorRow(doc, activeSince)),
    range: { key: range.key, from: range.from, to: range.to },
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      hasNext: page * limit < total,
      hasPrev: page > 1,
    },
  };
}

export async function getVisitor(id) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest('Invalid identifier');

  const settings = await getSettings();
  const visitor = await AnalyticsVisitorModel.findById(id).lean();
  if (!visitor) throw ApiError.notFound('Visitor session not found');

  const timeline = await AnalyticsPageViewModel.find({ sessionId: visitor.sessionId })
    .sort({ occurredAt: 1 })
    .limit(200)
    .select('path title occurredAt')
    .lean();

  return {
    visitor: toVisitorRow(visitor, activeFrom(settings)),
    timeline: timeline.map((item) => ({ path: item.path, title: item.title, at: item.occurredAt })),
  };
}

export async function getPages(query = {}) {
  const range = resolveRange(query);

  const items = await AnalyticsPageViewModel.aggregate([
    { $match: { occurredAt: { $gte: range.from, $lte: range.to } } },
    {
      $group: {
        _id: '$path',
        views: { $sum: 1 },
        title: { $last: '$title' },
        audiences: { $addToSet: '$sessionId' },
        lastSeenAt: { $max: '$occurredAt' },
      },
    },
    { $project: { path: '$_id', views: 1, title: 1, lastSeenAt: 1, visitors: { $size: '$audiences' } } },
    { $sort: { views: -1 } },
    { $limit: 50 },
  ]);

  return { range: { key: range.key, from: range.from, to: range.to }, items };
}

export async function getSources(query = {}) {
  const range = resolveRange(query);
  const rangeMatch = { firstSeenAt: { $gte: range.from, $lte: range.to } };

  const [sources, referrers, devices, browsers, operatingSystems] = await Promise.all([
    AnalyticsVisitorModel.aggregate([
      { $match: rangeMatch },
      { $group: { _id: '$source', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    AnalyticsVisitorModel.aggregate([
      { $match: { ...rangeMatch, referrerHost: { $ne: '' } } },
      { $group: { _id: '$referrerHost', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 25 },
    ]),
    AnalyticsVisitorModel.aggregate([
      { $match: rangeMatch },
      { $group: { _id: '$device', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    AnalyticsVisitorModel.aggregate([
      { $match: rangeMatch },
      { $group: { _id: '$browser', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    AnalyticsVisitorModel.aggregate([
      { $match: rangeMatch },
      { $group: { _id: '$os', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  return {
    range: { key: range.key, from: range.from, to: range.to },
    sources: sources.map((row) => ({ source: row._id || 'direct', count: row.count })),
    referrers: referrers.map((row) => ({ host: row._id, count: row.count })),
    devices: devices.map((row) => ({ device: row._id || 'desktop', count: row.count })),
    browsers: browsers.map((row) => ({ browser: row._id || 'Other', count: row.count })),
    operatingSystems: operatingSystems.map((row) => ({ os: row._id || 'Other', count: row.count })),
  };
}

/** Builds a CSV export. Raw IPs appear only when the retention window kept them. */
export async function exportVisitors(query = {}, admin) {
  const range = resolveRange(query);
  const settings = await getSettings();
  const activeSince = activeFrom(settings);

  const rows = await AnalyticsVisitorModel.find({ firstSeenAt: { $gte: range.from, $lte: range.to } })
    .sort({ lastSeenAt: -1 })
    .limit(EXPORT_MAX_ROWS)
    .lean();

  const header = [
    'IP address',
    'Country code',
    'Region',
    'City',
    'Device',
    'Browser',
    'OS',
    'Source',
    'Referrer',
    'Entry page',
    'Last page',
    'Page views',
    'First visit (UTC)',
    'Last activity (UTC)',
    'Session seconds',
  ];

  const lines = [header.map(csvCell).join(',')];
  for (const doc of rows) {
    const row = toVisitorRow(doc, activeSince);
    lines.push(
      [
        row.ip || 'anonymised',
        row.countryCode || 'unknown',
        row.region,
        row.city,
        row.device,
        row.browser,
        row.os,
        row.source,
        row.referrerHost,
        row.entryPath,
        row.exitPath,
        row.pageViewCount,
        row.firstSeenAt?.toISOString?.() ?? '',
        row.lastSeenAt?.toISOString?.() ?? '',
        row.durationSeconds,
      ]
        .map(csvCell)
        .join(','),
    );
  }

  await recordAudit({
    action: 'analytics.export',
    actor: admin?.id,
    actorEmail: admin?.email,
    role: admin?.role,
    ip: '',
    method: 'GET',
    path: '/api/v1/admin/analytics/export',
    status: 200,
    meta: { rows: rows.length, range: range.key },
  });

  return {
    csv: `\uFEFF${lines.join('\r\n')}`,
    filename: `future-xy-visitors-${range.key}-${dayKey(new Date())}.csv`,
    rows: rows.length,
  };
}

/* Retention ---------------------------------------------------------- */

/**
 * Anonymises old IPs and removes raw records past their retention window. TTL
 * indexes also expire documents, but this runs so a shortened retention setting
 * takes effect immediately instead of waiting for the next TTL sweep.
 */
export async function runMaintenance() {
  const settings = await getSettings();
  const ipCutoff = new Date(Date.now() - Math.max(1, settings.ipRetentionDays) * DAY);
  const rawCutoff = new Date(Date.now() - Math.max(1, settings.rawRetentionDays) * DAY);

  const [anonymised, views, sessions] = await Promise.all([
    AnalyticsVisitorModel.updateMany(
      { ip: { $ne: '' }, lastSeenAt: { $lt: ipCutoff } },
      { $set: { ip: '' } },
    ),
    AnalyticsPageViewModel.deleteMany({ occurredAt: { $lt: rawCutoff } }),
    AnalyticsVisitorModel.deleteMany({ lastSeenAt: { $lt: rawCutoff } }),
  ]);

  return {
    anonymisedIps: anonymised.modifiedCount ?? 0,
    deletedPageViews: views.deletedCount ?? 0,
    deletedSessions: sessions.deletedCount ?? 0,
  };
}

let maintenanceTimer = null;

/** Runs the retention job at boot and every six hours; safe to call repeatedly. */
export function startAnalyticsMaintenance() {
  if (maintenanceTimer) return;

  const run = () => {
    runMaintenance().catch((error) => {
      console.error('[analytics] maintenance failed:', error.message);
    });
  };

  run();
  maintenanceTimer = setInterval(run, 6 * 60 * 60 * 1000);
  maintenanceTimer.unref?.();
}

export function stopAnalyticsMaintenance() {
  if (!maintenanceTimer) return;
  clearInterval(maintenanceTimer);
  maintenanceTimer = null;
}

export async function deleteData({ scope = 'all' } = {}, admin) {
  if (!['all', 'expired'].includes(scope)) {
    throw ApiError.badRequest('Unknown deletion scope');
  }

  let visitorFilter = {};
  let viewFilter = {};

  if (scope === 'expired') {
    const settings = await getSettings();
    const cutoff = new Date(Date.now() - Math.max(1, settings.rawRetentionDays) * DAY);
    visitorFilter = { lastSeenAt: { $lt: cutoff } };
    viewFilter = { occurredAt: { $lt: cutoff } };
  }

  const [sessions, pageViews, daily] = await Promise.all([
    AnalyticsVisitorModel.deleteMany(visitorFilter),
    AnalyticsPageViewModel.deleteMany(viewFilter),
    scope === 'all' ? AnalyticsDailyModel.deleteMany({}) : Promise.resolve({ deletedCount: 0 }),
  ]);

  await recordAudit({
    action: `analytics.delete.${scope}`,
    actor: admin?.id,
    actorEmail: admin?.email,
    role: admin?.role,
    method: 'DELETE',
    path: '/api/v1/admin/analytics/data',
    status: 200,
    meta: {
      sessions: sessions.deletedCount ?? 0,
      pageViews: pageViews.deletedCount ?? 0,
      daily: daily.deletedCount ?? 0,
    },
  });

  return {
    deleted: {
      sessions: sessions.deletedCount ?? 0,
      pageViews: pageViews.deletedCount ?? 0,
      daily: daily.deletedCount ?? 0,
    },
  };
}
