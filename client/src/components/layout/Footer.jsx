import { Link } from 'react-router-dom';
import {
  APP_DESCRIPTION,
  APP_NAME,
  ContactIconLinks,
  NAV_LINKS,
  SERVICE_CATEGORIES,
  SocialLinks,
  formatDate,
} from '@futurexy/shared';
import { useSiteSettings } from '../../app/providers/SettingsProvider.jsx';
import { useCookieConsent } from '../../app/providers/ConsentProvider.jsx';
import logo from '../../assets/images/logo.png';

const LEGAL_LINKS = [
  { to: '/privacy-policy', label: 'Privacy Policy' },
  { to: '/cookie-policy', label: 'Cookie Policy' },
  { to: '/terms', label: 'Terms of Service' },
];

export function Footer() {
  const { settings, contact, socialLinks } = useSiteSettings();
  const { openPreferences } = useCookieConsent();

  const profiles = socialLinks.filter(
    (link) => !['telegramContact', 'whatsapp', 'telegramGroup', 'telegramChannel'].includes(link.key),
  );

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          <div className="footer__brand">
            <img className="brand__logo brand__logo--footer" src={logo} alt="FUTURE XY" />
            <p className="footer__brand-text">{settings?.description ?? APP_DESCRIPTION}</p>
            {profiles.length ? (
              <div style={{ marginTop: 16 }}>
                <SocialLinks links={profiles} />
              </div>
            ) : null}
          </div>

          <div>
            <h2 className="footer__title">Navigate</h2>
            <ul className="footer__links">
              {NAV_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="footer__title">Capabilities</h2>
            <ul className="footer__links">
              {SERVICE_CATEGORIES.slice(0, 5).map((category) => (
                <li key={category}>
                  <Link to="/services">{category}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="footer__title">Privacy &amp; Legal</h2>
            <ul className="footer__links">
              {LEGAL_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to}>{link.label}</Link>
                </li>
              ))}
              <li>
                <button type="button" className="footer__link-btn" onClick={openPreferences}>
                  Cookie Settings
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="footer__title">Contact</h2>
            <ContactIconLinks
              showLabels={false}
              keys={['telegramContact', 'whatsapp', 'telegramGroup', 'telegramChannel']}
              className="contact-icons--compact"
            />

            {contact.email || contact.phone ? (
              <ul className="footer__links" style={{ marginTop: 14 }}>
                {contact.email ? (
                  <li>
                    <a href={`mailto:${contact.email}`}>{contact.email}</a>
                  </li>
                ) : null}
                {contact.phone ? (
                  <li>
                    <a href={`tel:${contact.phone.replace(/\s+/g, '')}`}>{contact.phone}</a>
                  </li>
                ) : null}
              </ul>
            ) : null}
          </div>
        </div>

        <div className="footer__bottom">
          <span>
            © {new Date().getFullYear()} {settings?.siteName ?? APP_NAME}. All rights reserved.
          </span>
          <span>Built by FUTURE XY · Last updated {formatDate(new Date())}</span>
        </div>
      </div>
    </footer>
  );
}
