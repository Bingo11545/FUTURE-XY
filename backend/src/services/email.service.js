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

  // Ensure the centralized footer is present in every outgoing email, even when
  // a template did not include it explicitly. Templates that already include it
  // are detected via the marker comment and are left untouched (no duplicates).
  let finalHtml = html;
  if (typeof finalHtml === 'string' && !finalHtml.includes('FUTURE_XY_EMAIL_FOOTER')) {
    const footer = emailFooterHtml();
    if (finalHtml.includes('</body>')) {
      finalHtml = finalHtml.replace('</body>', `${footer}\n</body>`);
    } else {
      finalHtml = `${finalHtml}\n${footer}`;
    }
  }

  let finalText = text;
  if (typeof finalText === 'string' && !finalText.includes('FOLLOW US ON SOCIAL MEDIA')) {
    finalText = `${finalText}\n${emailFooterText()}`;
  }

  const maxAttempts = 3;
  let lastError = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const info = await activeTransporter.sendMail({
        from,
        to,
        subject: safeSubject,
        html: finalHtml,
        text: finalText,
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

// ---------------------------------------------------------------------------
// Universal branded email footer (social media + contact information).
// Reusable across every outgoing email template. Keep in sync with the official
// social links configured in shared/src/constants/socialLinks.js.
// ---------------------------------------------------------------------------

const EMAIL_SOCIAL_LINKS = [
  { key: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/people/Futurexy/61596711419287/' },
  { key: 'tiktok', label: 'TikTok', url: 'https://www.tiktok.com/@futurexy0' },
  { key: 'x', label: 'X (Twitter)', url: 'https://x.com/futurexy8t' },
  { key: 'telegramChannel', label: 'Telegram Channel', url: 'https://t.me/FUTUREXY0' },
  { key: 'telegramGroup', label: 'Telegram Group', url: 'https://t.me/FUTUREXY01' },
  { key: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/company/futurexy01/' },
];

const EMAIL_CONTACT = {
  phone: '0935224855',
  phoneTel: 'tel:+251935224855',
  whatsapp: 'https://wa.me/251935224855',
  website: 'https://futurexy.com.et',
  email: 'future.xy01@gmail.com',
};

function socialIconSvg(key) {
  const paths = {
    facebook: 'M13.5 21v-7.4h2.5l.4-2.9h-2.9V8.9c0-.8.2-1.4 1.4-1.4h1.6V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.2v2.3H8v2.9h2.6V21h2.9Z',
    tiktok: 'M16.5 2h-3v13.1a2.6 2.6 0 1 1-2-2.5V9.5a5.7 5.7 0 1 0 5 5.6V8.7c.9.7 2 1.1 3.2 1.2V6.8a3.2 3.2 0 0 1-3.2-3.2V2Z',
    x: 'M17.7 3h3.1l-6.8 7.8L22 21h-6.3l-4.9-6.4L5.2 21H2l7.3-8.3L2.3 3h6.4l4.4 5.8L17.7 3Zm-1.1 16.2h1.7L6.4 4.7H4.6l12 14.5Z',
    telegramChannel: 'M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v9a2.5 2.5 0 0 1-2.5 2.5H12l-4.2 3.1c-.5.4-1.3 0-1.3-.7V17h-.1A2.5 2.5 0 0 1 4 14.5v-9Zm4.2 3.2 7-2.3c.5-.2.9.4.6.8l-4 4.3-.2 2c0 .6-.8.7-1 .2l-1-2.2-1.6-1.9c-.4-.4-.2-1 .2-.9Z',
    telegramGroup: 'M9 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm7 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM9 11.5c-3 0-6 1.5-6 3.4V17h12v-2.1c0-1.9-3-3.4-6-3.4Zm7 .5c-.7 0-1.4.1-2 .3 1.2.9 2 2.1 2 3.5V17h6v-1.7c0-1.7-2.7-3.3-6-3.3Z',
    linkedin: 'M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14ZM8.3 18v-7H6v7h2.3ZM7.1 9.9a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6ZM18 18v-3.9c0-2.1-1.1-3.1-2.6-3.1-1.2 0-1.7.7-2 1.1v-1h-2.3V18h2.3v-3.5c0-.9.2-1.8 1.3-1.8s1.1 1 1.1 1.9V18H18Z',
  };
  const d = paths[key] || paths.telegramChannel;
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="vertical-align:middle;margin-right:6px;color:#22c55e;"><path d="${d}"/></svg>`;
}

export function emailFooterHtml() {
  const socialLinks = EMAIL_SOCIAL_LINKS.map((item) => {
    const safeUrl = escapeHtml(item.url);
    const safeLabel = escapeHtml(item.label);
    return `<a href="${safeUrl}" style="display:inline-block;margin:0 14px 8px 0;color:#cbd5e1;text-decoration:none;font-size:13px;line-height:1.6;white-space:nowrap;">${socialIconSvg(item.key)}<span style="vertical-align:middle;">${safeLabel}</span></a>`;
  }).join('');

  return `
    <!-- FUTURE_XY_EMAIL_FOOTER -->
    <div style="margin-top:28px;padding-top:20px;border-top:1px solid rgba(34,197,94,0.22);">
      <p style="margin:0 0 12px;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#22c55e;font-weight:700;">FOLLOW US ON SOCIAL MEDIA</p>
      <div style="margin:0 0 18px;line-height:2;">${socialLinks}</div>
      <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#22c55e;font-weight:700;">Contact FUTURE XY</p>
      <p style="margin:0;font-size:13px;line-height:1.9;color:#94a3b8;">
        Phone: <a href="${escapeHtml(EMAIL_CONTACT.phoneTel)}" style="color:#22c55e;text-decoration:none;">${escapeHtml(EMAIL_CONTACT.phone)}</a><br />
        WhatsApp: <a href="${escapeHtml(EMAIL_CONTACT.whatsapp)}" style="color:#22c55e;text-decoration:none;">${escapeHtml(EMAIL_CONTACT.whatsapp)}</a><br />
        Website: <a href="${escapeHtml(EMAIL_CONTACT.website)}" style="color:#22c55e;text-decoration:none;">${escapeHtml(EMAIL_CONTACT.website)}</a><br />
        Email: <a href="mailto:${escapeHtml(EMAIL_CONTACT.email)}" style="color:#22c55e;text-decoration:none;">${escapeHtml(EMAIL_CONTACT.email)}</a>
      </p>
      <p style="margin:16px 0 0;font-size:11px;color:#64748b;text-align:center;">&copy; FUTURE XY. All rights reserved.</p>
    </div>
  `;
}

export function emailFooter() {
  return emailFooterHtml();
}

export function emailFooterText() {
  const social = EMAIL_SOCIAL_LINKS.map((item) => `${item.label}: ${item.url}`).join('\n');
  return [
    '',
    '---',
    'FOLLOW US ON SOCIAL MEDIA',
    social,
    '',
    'Contact FUTURE XY',
    `Phone: ${EMAIL_CONTACT.phone} (${EMAIL_CONTACT.phoneTel})`,
    `WhatsApp: ${EMAIL_CONTACT.whatsapp}`,
    `Website: ${EMAIL_CONTACT.website}`,
    `Email: ${EMAIL_CONTACT.email}`,
    '',
    '(c) FUTURE XY. All rights reserved.',
  ].join('\n');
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
    ${emailFooterHtml()}
  `;
  return {
    subject,
    html: layout('Verify your subscription', body),
    text: `Verify your FUTURE XY subscription: ${verificationUrl}${emailFooterText()}`,
  };
}

export function newsletterWelcomeEmail({ unsubscribeUrl }) {
  const subject = 'Welcome to FUTURE XY';
  const body = `
    <p>Your subscription is confirmed.</p>
    <p>You will receive updates about digital services, new products, technology, and exclusive offers.</p>
    ${emailFooterHtml()}
    <p style="font-size:13px;color:#94a3b8;margin-top:24px;">You can unsubscribe at any time: <a href="${escapeHtml(unsubscribeUrl)}" style="color:#00e5ff;">unsubscribe</a>.</p>
  `;
  return {
    subject,
    html: layout('Welcome to FUTURE XY', body),
    text: `Your FUTURE XY subscription is confirmed. Unsubscribe: ${unsubscribeUrl}${emailFooterText()}`,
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
    ${emailFooterHtml()}
  `;
  return {
    subject,
    html: layout('New Contact Inquiry', body),
    text: `New contact inquiry ${message.referenceId}\nName: ${message.name}\nEmail: ${message.email}\nPhone: ${message.phone || 'Not provided'}\nService: ${message.service || 'Not specified'}\nSubject: ${message.subject}\nMessage: ${message.message}\nSubmitted: ${submittedAt}\nDashboard: ${dashboardUrl}${emailFooterText()}`,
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
    ${emailFooterHtml()}
  `;
  return {
    subject,
    html: layout('We Received Your Message', body),
    text: `Hi ${message.name},\n\nThank you for contacting FUTURE XY. Your message has been received. Our team will review your request and get back to you.\nSelected service: ${message.service || 'Not specified'}\nReference ID: ${message.referenceId}\nVisit: ${websiteUrl}${emailFooterText()}`,
  };
}

export function newsletterAnnouncementEmail({ subject, content, unsubscribeUrl }) {
  const body = `
    <div style="white-space:pre-wrap;">${escapeHtml(content)}</div>
    ${emailFooterHtml()}
    <hr style="border:0;border-top:1px solid rgba(0,229,255,0.12);margin:28px 0;" />
    <p style="font-size:12px;color:#64748b;">You received this because you subscribed to FUTURE XY updates. <a href="${escapeHtml(unsubscribeUrl)}" style="color:#00e5ff;">Unsubscribe</a>.</p>
  `;
  return {
    subject,
    html: layout(subject, body),
    text: `${content}\n\nUnsubscribe: ${unsubscribeUrl}${emailFooterText()}`,
  };
}

export function systemUpdateEmail({ title, content, updateUrl, unsubscribeUrl }) {
  const subject = `FUTURE XY Update: ${title}`;
  const body = `
    <h2 style="color:#ffffff;margin-top:0;">${escapeHtml(title)}</h2>
    <div style="white-space:pre-wrap;">${escapeHtml(content)}</div>
    ${updateUrl ? `<p style="margin-top:20px;"><a href="${escapeHtml(updateUrl)}" style="color:#00e5ff;">Read the full announcement</a></p>` : ''}
    ${emailFooterHtml()}
    <hr style="border:0;border-top:1px solid rgba(0,229,255,0.12);margin:28px 0;" />
    <p style="font-size:12px;color:#64748b;">You received this because you subscribed to FUTURE XY updates. <a href="${escapeHtml(unsubscribeUrl)}" style="color:#00e5ff;">Unsubscribe</a>.</p>
  `;
  return {
    subject,
    html: layout(subject, body),
    text: `${title}\n\n${content}\n\n${updateUrl ? `Full announcement: ${updateUrl}\n` : ''}Unsubscribe: ${unsubscribeUrl}${emailFooterText()}`,
  };
}

export function adminNotificationEmail({ title, body }) {
  const htmlBody = `<div style="white-space:pre-wrap;">${escapeHtml(body)}</div>${emailFooterHtml()}`;
  return {
    subject: title,
    html: layout(title, htmlBody),
    text: `${title}\n\n${body}${emailFooterText()}`,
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