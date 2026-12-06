import crypto from 'node:crypto';
import { SubscriberModel, hashToken, generateToken } from '../../models/Subscriber.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPagination } from '../../utils/ApiResponse.js';
import { buildListQuery } from '../../utils/listQuery.js';
import {
  sendVerificationEmail,
  sendWelcomeEmail,
  sendNewsletterCampaign,
  isEmailConfigured,
} from '../../services/email.service.js';
import { env } from '../../config/env.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase();
}

function validateEmail(email) {
  if (!email || !EMAIL_RE.test(email) || email.length > 254) {
    throw ApiError.validation('Enter a valid email address', [{ field: 'email', message: 'Enter a valid email address' }]);
  }
}

function clientOrigin() {
  return String(env.clientUrl ?? '')
    .split(',')
    .map((value) => value.trim().replace(/\/+$/, ''))
    .filter(Boolean)[0] ?? '';
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function subscribe(rawEmail, meta = {}) {
  const email = normalizeEmail(rawEmail);
  validateEmail(email);

  const now = new Date();
  const verificationExpiresAt = new Date(now.getTime() + env.newsletter.verificationHours * 60 * 60 * 1000);
  const verificationToken = generateToken();
  const verificationTokenHash = hashToken(verificationToken);
  const unsubscribeToken = generateToken();
  const unsubscribeTokenHash = hashToken(unsubscribeToken);

  let subscriber = await SubscriberModel.findOne({ email });

  if (subscriber && subscriber.status === 'subscribed') {
    // Do not reveal subscription state or resend mail for already-active addresses.
    return { message: 'If your email is eligible, a verification link has been sent.' };
  }

  if (subscriber && subscriber.status === 'pending') {
    subscriber.verificationTokenHash = verificationTokenHash;
    subscriber.verificationExpiresAt = verificationExpiresAt;
    subscriber.unsubscribeTokenHash = unsubscribeTokenHash;
    subscriber.meta = { ...subscriber.meta, ...meta };
    await subscriber.save();
  } else if (subscriber && subscriber.status === 'unsubscribed') {
    subscriber.status = 'pending';
    subscriber.unsubscribedAt = null;
    subscriber.verifiedAt = null;
    subscriber.subscribedAt = null;
    subscriber.verificationTokenHash = verificationTokenHash;
    subscriber.verificationExpiresAt = verificationExpiresAt;
    subscriber.unsubscribeTokenHash = unsubscribeTokenHash;
    subscriber.meta = { ...subscriber.meta, ...meta };
    await subscriber.save();
  } else {
    subscriber = await SubscriberModel.create({
      email,
      status: 'pending',
      verificationTokenHash,
      verificationExpiresAt,
      unsubscribeTokenHash,
      meta: { ...meta, source: meta.source ?? 'website' },
    });
  }

  const verificationUrl = `${clientOrigin()}/newsletter/verify?token=${encodeURIComponent(verificationToken)}`;

  // Send the verification email only when SMTP is configured. A delivery failure
  // (e.g. authentication or network error) is reported to the caller instead of
  // being swallowed, so the subscriber sees an accurate message. The pending
  // record is kept so a retry can be attempted later.
  if (isEmailConfigured()) {
    try {
      await sendVerificationEmail({ to: email, verificationUrl });
    } catch (error) {
      console.error('[newsletter] verification email failed:', error?.message ?? error);
      throw new ApiError(
        502,
        "We couldn't send your verification email. Please try again later.",
      );
    }
  }

  return { message: 'If your email is eligible, a verification link has been sent.' };
}

export async function verify(rawToken) {
  const token = String(rawToken ?? '').trim();
  if (!token || token.length < 16) {
    throw ApiError.badRequest('Invalid or expired verification link');
  }

  const tokenHash = hashToken(token);
  const now = new Date();
  const subscriber = await SubscriberModel.findOne({
    verificationTokenHash: tokenHash,
    status: 'pending',
    verificationExpiresAt: { $gt: now },
  });

  if (!subscriber) {
    throw ApiError.badRequest('Invalid or expired verification link');
  }

  // Single-use: clear the verification token immediately.
  const unsubscribeToken = generateToken();
  subscriber.status = 'subscribed';
  subscriber.verifiedAt = now;
  subscriber.subscribedAt = now;
  subscriber.verificationTokenHash = null;
  subscriber.verificationExpiresAt = null;
  subscriber.unsubscribeTokenHash = hashToken(unsubscribeToken);
  await subscriber.save();

  const unsubscribeUrl = `${clientOrigin()}/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;
  try {
    await sendWelcomeEmail({ to: subscriber.email, unsubscribeUrl });
  } catch {
    // Subscription is already confirmed; email failure is logged by the mailer.
  }

  return { message: 'Your subscription is confirmed.' };
}

export async function unsubscribe(rawTokenOrEmail) {
  const value = String(rawTokenOrEmail ?? '').trim();
  if (!value) {
    return { message: 'If your email is subscribed, it has been unsubscribed.' };
  }

  let subscriber = null;
  if (value.includes('@')) {
    subscriber = await SubscriberModel.findOne({ email: value.toLowerCase() });
  } else {
    subscriber = await SubscriberModel.findOne({ unsubscribeTokenHash: hashToken(value) });
  }

  if (subscriber && subscriber.status !== 'unsubscribed') {
    subscriber.status = 'unsubscribed';
    subscriber.unsubscribedAt = new Date();
    await subscriber.save();
  }

  return { message: 'If your email is subscribed, it has been unsubscribed.' };
}

export async function getStats() {
  const [total, pending, subscribed, unsubscribed] = await Promise.all([
    SubscriberModel.countDocuments({}),
    SubscriberModel.countDocuments({ status: 'pending' }),
    SubscriberModel.countDocuments({ status: 'subscribed' }),
    SubscriberModel.countDocuments({ status: 'unsubscribed' }),
  ]);
  return { total, pending, subscribed, unsubscribed };
}

export async function listSubscribers(query = {}) {
  const { filter, sort, skip, limit, page } = buildListQuery(query, {
    allowedFilters: ['status'],
    searchFields: ['email'],
    defaultSort: { createdAt: -1 },
  });

  const [items, total] = await Promise.all([
    SubscriberModel.find(filter)
      .select('email status subscribedAt verifiedAt unsubscribedAt createdAt updatedAt')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    SubscriberModel.countDocuments(filter),
  ]);

  return { items, pagination: buildPagination({ page, limit, total }) };
}

export async function exportVerifiedCsv() {
  const subscribers = await SubscriberModel.find({ status: 'subscribed' })
    .select('email verifiedAt subscribedAt createdAt')
    .sort({ verifiedAt: -1, createdAt: -1 })
    .lean();

  const lines = ['email,verifiedAt,subscribedAt,createdAt'];
  for (const subscriber of subscribers) {
    const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
    lines.push(
      [
        escape(subscriber.email),
        escape(subscriber.verifiedAt?.toISOString() ?? ''),
        escape(subscriber.subscribedAt?.toISOString() ?? ''),
        escape(subscriber.createdAt?.toISOString() ?? ''),
      ].join(','),
    );
  }
  return lines.join('\n');
}

export async function unsubscribeOne(id) {
  const subscriber = await SubscriberModel.findById(id);
  if (!subscriber) throw ApiError.notFound('Subscriber not found');
  if (subscriber.status !== 'unsubscribed') {
    subscriber.status = 'unsubscribed';
    subscriber.unsubscribedAt = new Date();
    await subscriber.save();
  }
  return subscriber.toObject();
}

export async function sendCampaign({ subject, content, adminEmail }) {
  const cleanSubject = String(subject ?? '').trim();
  const cleanContent = String(content ?? '').trim();
  if (!cleanSubject || cleanSubject.length > 180) {
    throw ApiError.validation('Validation failed', [{ field: 'subject', message: 'Subject is required (max 180 characters)' }]);
  }
  if (!cleanContent || cleanContent.length > 20000) {
    throw ApiError.validation('Validation failed', [{ field: 'content', message: 'Content is required (max 20000 characters)' }]);
  }
  if (!isEmailConfigured()) {
    throw ApiError.badRequest('Email is not configured');
  }

  const subscribers = await SubscriberModel.find({ status: 'subscribed' })
    .select('email unsubscribeTokenHash')
    .lean();

  let sent = 0;
  let failed = 0;
  const errors = [];

  for (let index = 0; index < subscribers.length; index += env.newsletter.batchSize) {
    const batch = subscribers.slice(index, index + env.newsletter.batchSize);
    await Promise.all(
      batch.map(async (subscriber) => {
        const unsubscribeToken = generateToken();
        await SubscriberModel.updateOne(
          { _id: subscriber._id },
          { $set: { unsubscribeTokenHash: hashToken(unsubscribeToken) } },
        );

        const unsubscribeUrl = `${clientOrigin()}/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;

        let attempts = 0;
        while (attempts < 3) {
          attempts += 1;
          try {
            await sendNewsletterCampaign({
              to: subscriber.email,
              subject: cleanSubject,
              content: cleanContent,
              unsubscribeUrl,
            });
            sent += 1;
            return;
          } catch (error) {
            if (attempts >= 3) {
              failed += 1;
              errors.push({ email: subscriber.email, message: error?.message ?? 'send failed' });
            } else {
              await sleep(250 * attempts);
            }
          }
        }
      }),
    );

    if (index + env.newsletter.batchSize < subscribers.length) {
      await sleep(env.newsletter.sendDelayMs);
    }
  }

  console.info(`[newsletter] campaign "${cleanSubject}" by ${adminEmail}: sent=${sent}, failed=${failed}, total=${subscribers.length}`);
  return {
    total: subscribers.length,
    sent,
    failed,
    acceptedBySmtp: sent,
    errors: errors.slice(0, 20),
  };
}