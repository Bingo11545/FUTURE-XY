import { Link } from 'react-router-dom';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useCookieConsent } from '../app/providers/ConsentProvider.jsx';
import { LegalPageShell } from '../components/legal/LegalPageShell.jsx';

export function CookiePolicyPage() {
  usePageMeta({
    title: 'Cookie Policy',
    description:
      'The cookies and browser storage FUTURE XY uses, what each category does, how long it lasts, and how to change your consent.',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Cookie Policy', path: '/cookie-policy' },
    ],
  });

  const { config, openPreferences } = useCookieConsent();

  return (
    <LegalPageShell
      title="Cookie Policy"
      lead="This page lists the cookies and browser storage used on the FUTURE XY website, why they exist and how you can control them."
      updatedAt="November 2026"
    >
      <h2>What cookies and browser storage are</h2>
      <p>
        Cookies are small text files a website can ask your browser to store. Browser storage
        (<code>localStorage</code> and <code>sessionStorage</code>) works similarly but stays inside
        the page and is not sent with every request. This site uses both, and the same consent rules
        apply to each: nothing optional is stored before you allow it.
      </p>

      <h2>Essential</h2>
      <p>
        Essential storage is required for the site to work securely and cannot be switched off. It
        does not track you across other websites.
      </p>

      <div className="legal__table-wrap">
        <table className="legal__table">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Purpose</th>
              <th scope="col">Duration</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>fxy_session</code></td>
              <td>
                Signed administrator session for the dashboard. HttpOnly, Secure in production, and
                never readable by page scripts.
              </td>
              <td>Up to 8 hours, or until sign-out</td>
            </tr>
            <tr>
              <td><code>fxy_cookie_consent</code></td>
              <td>Remembers the cookie choice you made on this browser.</td>
              <td>180 days</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>Analytics (optional)</h2>
      <p>
        Set only after you choose “Accept all” or enable analytics in Cookie Settings. These entries
        let us count page views and group them into one visit. They contain a random identifier — no
        name, email or advertising ID.
      </p>

      <div className="legal__table-wrap">
        <table className="legal__table">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Purpose</th>
              <th scope="col">Duration</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>fxy_analytics_session</code></td>
              <td>
                Random session identifier so page views in one visit are counted together. Stored in
                session storage unless functional preferences are enabled.
              </td>
              <td>Ends after {config.sessionTimeoutMinutes} minutes of inactivity</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p>
        On our server, analytics records are kept for up to {config.retentionDays} days and raw IP
        addresses for up to {config.ipRetentionDays} days. We keep no advertising or cross-site
        cookies, and no analytics data is shared with ad networks.
      </p>

      <h2>Functional (optional)</h2>
      <p>
        Functional preferences remember optional choices on this browser, such as keeping a visit
        grouped in one session across tabs. They store the random visit identifier only — never form
        values or personal details.
      </p>

      <h2>How to manage your consent</h2>
      <p>
        Use the button below, or the “Cookie Settings” link in the footer of any page, to change your
        choice at any time. Rejecting optional storage stops all consent-dependent analytics; already
        recorded anonymous page views remain in the retention window until they expire.
      </p>
      <p>
        <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={openPreferences}>
          Open Cookie Settings
        </button>
      </p>

      <h2>Browser settings</h2>
      <p>
        Every browser lets you block or delete cookies and site data. Look under Settings → Privacy
        and security (Chrome, Edge), Settings → Privacy (Safari) or Settings → Privacy &amp; Security
        (Firefox). Blocking essential storage may stop parts of this site — in particular the admin
        dashboard — from working.
      </p>
      <p>
        If your browser sends a “Do Not Track” signal, we treat it as a request not to run analytics
        and skip tracking automatically.
      </p>

      <h2>More information</h2>
      <p>
        See our <Link to="/privacy-policy">Privacy Policy</Link> for what we collect and how long we
        keep it, or <Link to="/contact">contact us</Link> with any question about cookies.
      </p>
    </LegalPageShell>
  );
}
