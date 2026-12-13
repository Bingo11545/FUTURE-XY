import { Link } from 'react-router-dom';
import {
  ContactIconLinks,
  WHATSAPP_DISPLAY_NUMBER,
  WHATSAPP_URL,
} from '@futurexy/shared';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useSiteSettings } from '../app/providers/SettingsProvider.jsx';
import { useCookieConsent } from '../app/providers/ConsentProvider.jsx';
import { LegalPageShell } from '../components/legal/LegalPageShell.jsx';

export function PrivacyPolicyPage() {
  usePageMeta({
    title: 'Privacy Policy',
    description:
      'What FUTURE XY collects when you visit this website, including visitor analytics, IP address handling, cookies and your privacy rights.',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Privacy Policy', path: '/privacy-policy' },
    ],
  });

  const { contact, socialLinks } = useSiteSettings();
  const { config, openPreferences } = useCookieConsent();
  const supportLink = socialLinks.find((link) => link.key === 'telegramContact')?.url;

  return (
    <LegalPageShell
      title="Privacy Policy"
      lead="This policy explains what FUTURE XY collects when you use this website, why we collect it, and the choices you have. It describes current practice only — it is not legal advice."
      updatedAt="November 2026"
    >
      <h2>Who we are</h2>
      <p>
        FUTURE XY is a digital services studio that designs and builds websites, digital products,
        marketing campaigns and automation for businesses. This policy covers the FUTURE XY website
        and the visitor statistics we keep for it. It does not cover third-party websites we link to.
      </p>

      <h2>Information you give us</h2>
      <p>
        When you submit the contact form or place an order we receive what you choose to send: your
        name, email address, subject, message, and — for orders — the product, package and any notes
        you add. We use this only to answer you, prepare a quote and deliver what you ordered.
      </p>
      <p>
        We never ask for your password, card details or payment credentials through this website.
        Payment instructions are shared directly by our team after an order is confirmed.
      </p>

      <h2>Newsletter subscriptions</h2>
      <p>
        If you subscribe to the FUTURE XY newsletter, we store your email address and subscription
        status so we can send updates about digital services, new products, technology and exclusive
        offers. We use double opt-in: you must verify your email before receiving marketing emails.
        Every marketing email includes an unsubscribe link, and you can unsubscribe at any time. We
        do not share subscriber email addresses with third parties.
      </p>

      <h2>Visitor analytics</h2>
      <p>
        If you allow analytics, we record anonymous page views so we can see which pages help
        visitors and which need work. A record contains:
      </p>
      <ul>
        <li>the page path and page title, never the query string;</li>
        <li>the referring website&apos;s hostname (not the full URL);</li>
        <li>coarse device, browser and operating-system categories;</li>
        <li>your approximate country and, when the network provides it, region and city;</li>
        <li>the time of the visit and how long the session stayed active.</li>
      </ul>
      <p>
        We do not record names, email addresses, passwords, form contents, messages, payment
        information or anything you type into the site. We do not build advertising profiles and we do
        not sell or share analytics data.
      </p>

      <h2>IP addresses and approximate location</h2>
      <p>
        Our server sees the IP address of every request, as any web server does. For analytics we
        store that address in a restricted admin-only record, and a salted hash of it so we can count
        unique visitors without keeping the address itself. Raw IP addresses are removed after{' '}
        <strong>{config.ipRetentionDays} days</strong>; the hash cannot be turned back into an address.
      </p>
      <p>
        Country, region, city and timezone are approximate and come from coarse network information
        supplied by our hosting provider in front of the server — we never request device location and
        never use GPS. Geolocation can be wrong, especially on mobile networks or VPNs, and we do not
        use it to identify anyone.
      </p>
      <p>
        IP addresses are never returned by a public API. Only signed-in FUTURE XY administrators can
        see them, and they are removed automatically once the retention period ends.
      </p>

      <h2>Cookies and similar storage</h2>
      <p>
        The public website sets no advertising cookies and no third-party tracking cookies. Essential
        storage keeps the admin dashboard signed in and remembers your cookie choice. Optional
        analytics storage is used only after you allow it — see the{' '}
        <Link to="/cookie-policy">Cookie Policy</Link> for the exact entries.
      </p>
      <p>
        You can change or withdraw your choice at any time with{' '}
        <button type="button" className="footer__link-btn legal__inline-btn" onClick={openPreferences}>
          Cookie Settings
        </button>
        . If you reject optional storage we do not perform consent-dependent tracking.
      </p>

      <h2>How we use information</h2>
      <ul>
        <li>to reply to enquiries and prepare quotes;</li>
        <li>to confirm, deliver and support orders and digital products;</li>
        <li>to keep the website secure and prevent abuse of forms and APIs;</li>
        <li>to understand overall traffic and improve pages and content.</li>
      </ul>

      <h2>Data retention</h2>
      <ul>
        <li>Raw analytics records and page views: up to {config.retentionDays} days.</li>
        <li>Raw IP addresses inside analytics: up to {config.ipRetentionDays} days, then removed.</li>
        <li>Daily traffic totals with no identifiers: kept for up to two years.</li>
        <li>Contact messages and order records: kept while the enquiry or order is active and for as long as needed to support it afterwards.</li>
      </ul>
      <p>
        Expired analytics sessions are deleted automatically, and an administrator can remove all
        collected analytics data from the dashboard at any time.
      </p>

      <h2>Security</h2>
      <p>
        Analytics and dashboard traffic is served over HTTPS. Administrator sessions use short-lived,
        signed, HttpOnly cookies. Dashboard access is limited to authorised accounts, every analytics
        endpoint checks the session and role on the server, and administrative changes are logged.
        Exports of visitor records are restricted to the account owner and recorded in the audit log.
      </p>

      <h2>Third-party services</h2>
      <p>
        Our hosting provider and content delivery network process requests so the site can be served;
        they see IP addresses as part of normal web hosting. We do not send visitor IP addresses to a
        separate geolocation or advertising service. Links to Telegram, WhatsApp and social networks
        take you to those services, which apply their own policies once you open them.
      </p>

      <h2>Your privacy rights</h2>
      <p>
        Depending on where you live, you may have the right to ask what personal data we hold about
        you, to have it corrected or deleted, to withdraw consent for analytics, and to object to
        certain processing. We honour these requests for our own records. Because analytics data is
        anonymous and not linked to your identity, we usually cannot find a specific visitor&apos;s
        records — in that case we will explain what we can and cannot do.
      </p>
      <p>
        To make a request, contact us using the details below and tell us what you need. We may ask
        for enough information to confirm the request relates to you.
      </p>

      <h2>Children</h2>
      <p>
        This website is intended for businesses and adults. We do not knowingly collect information
        from children. If you believe a child has sent us personal information, contact us and we will
        remove it.
      </p>

      <h2>Changes to this policy</h2>
      <p>
        If our practices change we update this page and its “last updated” date. If a change affects
        analytics consent, the cookie banner will ask for your choice again.
      </p>

      <h2>Contact us about privacy</h2>
      <p>
        Use the contact form or the channels below for privacy questions, access requests, deletion
        requests and cookie questions. Please write “Privacy request” in the subject so it is routed
        correctly.
      </p>

      <div className="legal__contact">
        <ContactIconLinks />
        <ul className="legal__contact-list">
          {contact.email ? (
            <li>
              Email: <a href={`mailto:${contact.email}`}>{contact.email}</a>
            </li>
          ) : null}
          <li>
            Phone: 
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
              {WHATSAPP_DISPLAY_NUMBER}
            </a>
          </li>
          {supportLink ? (
            <li>
              Telegram support: <a href={supportLink} target="_blank" rel="noreferrer">message us</a>
            </li>
          ) : null}
          <li>
            Or use the <Link to="/contact">contact form</Link>.
          </li>
        </ul>
      </div>
    </LegalPageShell>
  );
}
