import { Link } from 'react-router-dom';
import {
  ContactIconLinks,
  WHATSAPP_DISPLAY_NUMBER,
  WHATSAPP_URL,
} from '@futurexy/shared';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useSiteSettings } from '../app/providers/SettingsProvider.jsx';
import { LegalPageShell } from '../components/legal/LegalPageShell.jsx';

export function TermsPage() {
  usePageMeta({
    title: 'Terms of Service',
    description:
      'The terms that apply when you use the FUTURE XY website, order a digital service or buy a digital product.',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Terms of Service', path: '/terms' },
    ],
  });

  const { contact } = useSiteSettings();

  return (
    <LegalPageShell
      title="Terms of Service"
      lead="These terms apply to the FUTURE XY website and to services and digital products ordered through it. By using the site you agree to them."
      updatedAt="November 2026"
    >
      <h2>Using this website</h2>
      <p>
        You may browse this website, submit enquiries and place orders for legitimate business or
        personal use. You agree not to attempt to break the site, probe its infrastructure, copy its
        content for resale, or use its forms and APIs to send spam or malicious requests.
      </p>

      <h2>Digital services</h2>
      <p>
        Website design, search visibility, advertising, automation and related services are delivered
        under a written scope agreed before work starts. The scope sets out deliverables, timeline,
        number of revision rounds and the price. Work outside that scope is quoted separately and
        only begins once you approve it.
      </p>
      <p>
        Project timelines depend on timely feedback and on you supplying the content, accounts and
        access needed. Delays in those inputs move the delivery date accordingly.
      </p>

      <h2>Digital products</h2>
      <p>
        Digital products are delivered electronically — typically as files, templates, accounts or
        setup instructions — after an order is confirmed. Because they are delivered immediately,
        they are not refundable once access or files have been provided, except where the delivered
        item does not match its description or cannot be used as described.
      </p>
      <p>
        Licences for digital products are for the buyer unless stated otherwise. You may not resell,
        redistribute or publish a product as your own.
      </p>

      <h2>Orders and payments</h2>
      <p>
        Submitting an order through the website is a request, not a completed contract. Our team
        confirms availability, the final price and the payment method directly before work or delivery
        begins. Prices are shown in Ethiopian Birr (ETB) where a price is listed; a package marked
        “contact us” is quoted individually.
      </p>
      <p>
        We never ask for card numbers or passwords through the website. Payment instructions are
        shared through our official channels only. If you receive payment instructions from any other
        source claiming to represent FUTURE XY, do not pay — verify with us first.
      </p>
      <p>
        Work may be paused if agreed payments are not received, and delivery may be withheld until an
        outstanding balance is settled.
      </p>

      <h2>Your responsibilities</h2>
      <ul>
        <li>provide accurate contact and order details;</li>
        <li>make sure you have the rights to any content, logo, image or text you send us;</li>
        <li>keep credentials you receive for delivered products secure;</li>
        <li>use the services and products lawfully.</li>
      </ul>

      <h2>Intellectual property</h2>
      <p>
        The FUTURE XY name, logo, site design, copy and code remain ours. On full payment, ownership
        of the custom deliverables described in your project scope passes to you, except for our
        pre-existing tools, libraries and internal frameworks, which remain ours and may be reused.
        Third-party components keep their own licences.
      </p>

      <h2>Service availability</h2>
      <p>
        We aim to keep this website available, but we do not guarantee uninterrupted access. The site
        may be offline for maintenance, hosting changes or reasons outside our control. Analytics
        figures are indicative and may under-count visitors who block tracking or use privacy tools.
      </p>

      <h2>Limitations and disclaimers</h2>
      <p>
        Services are provided with reasonable professional skill, but no specific commercial result —
        including search ranking, advertising performance or revenue — is guaranteed. To the extent
        permitted by applicable law, our liability for any claim connected with this website or an
        order is limited to the amount you paid for the specific service or product concerned. We are
        not liable for indirect losses such as lost profit or lost data where you failed to keep your
        own backups.
      </p>
      <p>
        Nothing in these terms excludes rights you have under mandatory consumer-protection law.
      </p>

      <h2>Changes to these terms</h2>
      <p>
        We may update these terms as our services change. The version published on this page at the
        time of your order is the one that applies to that order.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms, an order or a delivery? Reach us through the channels below or
        the <Link to="/contact">contact form</Link>.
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
          <li>
            Read our <Link to="/privacy-policy">Privacy Policy</Link> and{' '}
            <Link to="/cookie-policy">Cookie Policy</Link>.
          </li>
        </ul>
      </div>
    </LegalPageShell>
  );
}
