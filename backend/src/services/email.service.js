import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;
let verified = false;

export function isEmailConfigured() {
  return Boolean(env.email.host && env.email.fromAddress);
}

export function primaryClientOrigin() {
  return String(env.clientUrl ?? '')
    .split(',')
    .map((value) => value.trim().replace(/\/+$/, ''))
    .filter(Boolean)[0] ?? '';
}

export function primaryAdminOrigin() {
  return String(env.adminUrl ?? env.clientUrl ?? '')
    .split(',')
    .map((value) => value.trim().replace(/\/+$/, ''))
    .filter(Boolean)[0] ?? '';
}

function getTransporter() {
  if (transporter) return transporter;
  if (!isEmailConfigured()) return null;

  transporter = nodemailer.createTransport({
    host: env.email.host,
    port: env.email.port,
    secure: env.email.secure,
    auth: env.email.user ? { user: env.email.user, pass: env.email.password } : undefined,
    tls: { rejectUnauthorized: true },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });

  return transporter;
}

export async function verifyEmailConfig() {
  if (!isEmailConfigured()) {
    console.warn('[email] SMTP is not configured; email features are disabled');
    return false;
  }

  try {
    const activeTransporter = getTransporter();
    await activeTransporter.verify();
    verified = true;
    console.log(`[email] SMTP ready (${env.email.host}:${env.email.port}, secure=${env.email.secure})`);
    return true;
  } catch (error) {
    verified = false;
    console.error('[email] SMTP verification failed:', error?.message ?? error);
    return false;
  }
}

function isTransientEmailError(error) {
  const code = String(error?.code ?? '').toUpperCase();
  const responseCode = Number(error?.responseCode ?? 0);
  if (['ETIMEDOUT', 'ECONNRESET', 'ECONNREFUSED', 'ESOCKET', 'EHOSTUNREACH', 'ENETUNREACH'].includes(code)) {
    return true;
  }
  if (responseCode >= 400 && responseCode < 500) return true;
  return false;
}

export async function sendMail({ to, subject, html, text, headers = {}, replyTo } = {}) {
  if (!isEmailConfigured()) {
    throw new Error('Email is not configured');
  }

  const activeTransporter = getTransporter();
  const safeSubject = String(subject ?? '').replace(/[\r\n]+/g, ' ').trim();
  const from = env.email.fromAddress
    ? `"${env.email.fromName}" <${env.email.fromAddress}>`
    : env.email.fromName;

  const maxAttempts = 3;
  let lastError = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const info = await activeTransporter.sendMail({
        from,
        to,
        subject: safeSubject,
        html,
        text,
        headers,
        replyTo,
      });
      return {
        accepted: info.accepted ?? [],
        rejected: info.rejected ?? [],
        messageId: info.messageId ?? null,
        response: info.response ?? null,
      };
    } catch (error) {
      lastError = error;
      console.error('[email] send failed:', error?.message ?? error);
      if (attempt >= maxAttempts || !isTransientEmailError(error)) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
    }
  }
  throw lastError;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function layout(title, bodyHtml) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background:#050816;color:#e6edf7;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#050816;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#0b1224;border:1px solid rgba(0,229,255,0.18);border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:28px 32px;border-bottom:1px solid rgba(0,229,255,0.12);">
                <div style="font-family:monospace;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:#00e5ff;">FUTURE XY</div>
                <h1 style="margin:12px 0 0;font-size:24px;line-height:1.2;color:#ffffff;">${escapeHtml(title)}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;font-size:15px;line-height:1.7;color:#cbd5e1;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px;border-top:1px solid rgba(0,229,255,0.12);font-size:12px;color:#64748b;">
                FUTURE XY · Digital services, products and technology.<br />
                You are receiving this email because you contacted FUTURE XY.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function newsletterVerificationEmail({ verificationUrl }) {
  const subject = 'Verify your FUTURE XY subscription';
  const body = `
    <p>Welcome to FUTURE XY.</p>
    <p>Please confirm your email address to start receiving updates about digital services, new products, technology, and exclusive offers.</p>
    <p style="margin:28px 0;">
      <a href="${escapeHtml(verificationUrl)}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:#00e5ff;color:#04070f;font-weight:700;text-decoration:none;">Verify email address</a>
    </p>
    <p style="font-size:13px;color:#94a3b8;">If the button does not work, copy and paste this link into your browser:<br /><span style="word-break:break-all;color:#00e5ff;">${escapeHtml(verificationUrl)}</span></p>
    <p style="font-size:13px;color:#94a3b8;">This link expires in ${env.newsletter.verificationHours} hours and can only be used once.</p>
  `;
  return {
    subject,
    html: layout('Verify your subscription', body),
    text: `Verify your FUTURE XY subscription: ${verificationUrl}`,
  };
}

export function newsletterWelcomeEmail({ unsubscribeUrl }) {
  const subject = 'Welcome to FUTURE XY';
  const body = `
    <p>Your subscription is confirmed.</p>
    <p>You will receive updates about digital services, new products, technology, and exclusive offers.</p>
    <p style="font-size:13px;color:#94a3b8;margin-top:24px;">You can unsubscribe at any time: <a href="${escapeHtml(unsubscribeUrl)}" style="color:#00e5ff;">unsubscribe</a>.</p>
  `;
  return {
    subject,
    html: layout('Welcome to FUTURE XY', body),
    text: `Your FUTURE XY subscription is confirmed. Unsubscribe: ${unsubscribeUrl}`,
  };
}

export function contactAdminNotificationEmail(message) {
  const subject = 'New Contact Inquiry - FUTURE XY';
  const dashboardUrl = `${primaryAdminOrigin()}/messages`;
  const submittedAt = message.createdAt ? new Date(message.createdAt).toISOString() : new Date().toISOString();
  const body = `
    <p>A new contact inquiry was submitted.</p>
    <p><strong>Full name:</strong> ${escapeHtml(message.name)}</p>
    <p><strong>Email address:</strong> ${escapeHtml(message.email)}</p>
    <p><strong>Phone number:</strong> ${escapeHtml(message.phone || 'Not provided')}</p>
    <p><strong>Selected service:</strong> ${escapeHtml(message.service || 'Not specified')}</p>
    <p><strong>Subject:</strong> ${escapeHtml(message.subject)}</p>
    <p><strong>Complete message:</strong></p>
    <p style="white-space:pre-wrap;">${escapeHtml(message.message)}</p>
    <p><strong>Inquiry reference ID:</strong> ${escapeHtml(message.referenceId)}</p>
    <p><strong>Submission date and time:</strong> ${escapeHtml(submittedAt)}</p>
    <p><strong>Admin dashboard:</strong> <a href="${escapeHtml(dashboardUrl)}" style="color:#00e5ff;">View inquiry</a></p>
  `;
  return {
    subject,
    html: layout('New Contact Inquiry', body),
    text: `New contact inquiry ${message.referenceId}\nName: ${message.name}\nEmail: ${message.email}\nPhone: ${message.phone || 'Not provided'}\nService: ${message.service || 'Not specified'}\nSubject: ${message.subject}\nMessage: ${message.message}\nSubmitted: ${submittedAt}\nDashboard: ${dashboardUrl}`,
    replyTo: message.email,
  };
}

export function contactVisitorConfirmationEmail(message) {
  const subject = 'We Received Your Message - FUTURE XY';
  const websiteUrl = primaryClientOrigin() || 'https://futurexy.com.et';
  const body = `
    <p>Hi ${escapeHtml(message.name)},</p>
    <p>Thank you for contacting FUTURE XY. Your message has been received. Our team will review your request and get back to you.</p>
    <p><strong>Selected service:</strong> ${escapeHtml(message.service || 'Not specified')}</p>
    <p><strong>Reference ID:</strong> ${escapeHtml(message.referenceId)}</p>
    <p>We aim to respond as soon as possible. Please keep your reference ID for future correspondence.</p>
    <p><a href="${escapeHtml(websiteUrl)}" style="color:#00e5ff;">Visit FUTURE XY</a></p>
  `;
  return {
    subject,
    html: layout('We Received Your Message', body),
    text: `Hi ${message.name},\n\nThank you for contacting FUTURE XY. Your message has been received. Our team will review your request and get back to you.\nSelected service: ${message.service || 'Not specified'}\nReference ID: ${message.referenceId}\nVisit: ${websiteUrl}`,
  };
}

export function newsletterAnnouncementEmail({ subject, content, unsubscribeUrl }) {
  const body = `
    <div style="white-space:pre-wrap;">${escapeHtml(content)}</div>
    <hr style="border:0;border-top:1px solid rgba(0,229,255,0.12);margin:28px 0;" />
    <p style="font-size:12px;color:#64748b;">You received this because you subscribed to FUTURE XY updates. <a href="${escapeHtml(unsubscribeUrl)}" style="color:#00e5ff;">Unsubscribe</a>.</p>
  `;
  return {
    subject,
    html: layout(subject, body),
    text: `${content}\n\nUnsubscribe: ${unsubscribeUrl}`,
  };
}

export function systemUpdateEmail({ title, content, updateUrl, unsubscribeUrl }) {
  const subject = `FUTURE XY Update: ${title}`;
  const body = `
    <h2 style="color:#ffffff;margin-top:0;">${escapeHtml(title)}</h2>
    <div style="white-space:pre-wrap;">${escapeHtml(content)}</div>
    ${updateUrl ? `<p style="margin-top:20px;"><a href="${escapeHtml(updateUrl)}" style="color:#00e5ff;">Read the full announcement</a></p>` : ''}
    <hr style="border:0;border-top:1px solid rgba(0,229,255,0.12);margin:28px 0;" />
    <p style="font-size:12px;color:#64748b;">You received this because you subscribed to FUTURE XY updates. <a href="${escapeHtml(unsubscribeUrl)}" style="color:#00e5ff;">Unsubscribe</a>.</p>
  `;
  return {
    subject,
    html: layout(subject, body),
    text: `${title}\n\n${content}\n\n${updateUrl ? `Full announcement: ${updateUrl}\n` : ''}Unsubscribe: ${unsubscribeUrl}`,
  };
}

export function adminNotificationEmail({ title, body }) {
  return {
    subject: title,
    html: layout(title, `<div style="white-space:pre-wrap;">${escapeHtml(body)}</div>`),
    text: `${title}\n\n${body}`,
  };
}

export async function safeSend(templateResult, to, options = {}) {
  try {
    return await sendMail({ to, ...templateResult, ...options });
  } catch {
    return null;
  }
}

export async function sendVerificationEmail({ to, verificationUrl }) {
  const template = newsletterVerificationEmail({ verificationUrl });
  return sendMail({ to, ...template });
}

export async function sendWelcomeEmail({ to, unsubscribeUrl }) {
  const template = newsletterWelcomeEmail({ unsubscribeUrl });
  return sendMail({ to, ...template });
}

export async function sendContactNotification(message, to = env.email.adminNotification) {
  if (!to) return null;
  const template = contactAdminNotificationEmail(message);
  return sendMail({ to, ...template, replyTo: message.email });
}

export async function sendContactConfirmation(message) {
  const template = contactVisitorConfirmationEmail(message);
  return sendMail({ to: message.email, ...template });
}

export async function sendAdminNotification({ to = env.email.adminNotification, title, body } = {}) {
  if (!to) return null;
  const template = adminNotificationEmail({ title, body });
  return sendMail({ to, ...template });
}

export async function sendNewsletterCampaign({ to, subject, content, unsubscribeUrl }) {
  const template = newsletterAnnouncementEmail({ subject, content, unsubscribeUrl });
  return sendMail({ to, ...template });
}

export async function sendSystemUpdateCampaign({ to, title, content, updateUrl, unsubscribeUrl }) {
  const template = systemUpdateEmail({ title, content, updateUrl, unsubscribeUrl });
  return sendMail({ to, ...template });
}