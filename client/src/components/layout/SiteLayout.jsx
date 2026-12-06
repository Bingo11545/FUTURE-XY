import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar.jsx';
import { Footer } from './Footer.jsx';
import { NewsletterSection } from '../../sections/NewsletterSection.jsx';
import { SocialDock } from './SocialDock.jsx';
import { CursorGlow } from '../fx/CursorGlow.jsx';
import { MatrixRain } from '../fx/MatrixRain.jsx';
import { CookieBanner, CookiePreferences } from '../consent/CookieBanner.jsx';
import { RouteTracker } from '../system/RouteTracker.jsx';
import { SiteSettingsProvider } from '../../app/providers/SettingsProvider.jsx';
import { CookieConsentProvider } from '../../app/providers/ConsentProvider.jsx';

export function SiteLayout() {
  const { pathname } = useLocation();

  return (
    <CookieConsentProvider>
      <SiteSettingsProvider>
        <div className="site">
          <MatrixRain />
          <a className="skip-link" href="#main">
            Skip to content
          </a>
          <Navbar />
          <main id="main">
            {/* Keyed by path so each navigation plays one short entrance. */}
            <div className="page-shell" key={pathname}>
              <Outlet />
            </div>
          </main>
          <NewsletterSection />
          <Footer />
          <SocialDock />
          <CursorGlow />
          <RouteTracker />
          <CookieBanner />
          <CookiePreferences />
          <ScrollRestoration />
        </div>
      </SiteSettingsProvider>
    </CookieConsentProvider>
  );
}
