import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Modal } from '@futurexy/shared';
import { useCookieConsent } from '../../app/providers/ConsentProvider.jsx';

/** Bottom consent banner: never full screen, always dismissible by a clear choice. */
export function CookieBanner() {
  const { bannerOpen, acceptAll, rejectOptional, openPreferences } = useCookieConsent();

  if (!bannerOpen) return null;

  return (
    <aside
      className="cookie-banner"
      role="region"
      aria-labelledby="cookie-banner-title"
      aria-describedby="cookie-banner-text"
    >
      <div className="cookie-banner__body">
        <p className="cookie-banner__title" id="cookie-banner-title">
          Cookies &amp; privacy
        </p>
        <p className="cookie-banner__text" id="cookie-banner-text">
          Essential cookies keep FUTURE XY running. With your permission we also collect anonymous
          page-view statistics — no names, no form content, no advertising profiles. Read our{' '}
          <Link to="/cookie-policy">Cookie Policy</Link>.
        </p>
      </div>

      <div className="cookie-banner__actions">
        <Button size="sm" onClick={acceptAll}>
          Accept all
        </Button>
        <Button size="sm" variant="secondary" onClick={rejectOptional}>
          Reject optional
        </Button>
        <button type="button" className="cookie-banner__settings" onClick={openPreferences}>
          Cookie settings
        </button>
      </div>
    </aside>
  );
}

/** Reusable preferences dialog, also opened from the footer. */
export function CookiePreferences() {
  const { consent, config, preferencesOpen, closePreferences, savePreferences, setOptOut, optedOut } =
    useCookieConsent();

  const [analytics, setAnalytics] = useState(consent?.analytics === true);
  const [functional, setFunctional] = useState(consent?.functional === true);

  // Re-sync toggles whenever the dialog is reopened.
  useEffect(() => {
    if (!preferencesOpen) return;
    setAnalytics(consent?.analytics === true);
    setFunctional(consent?.functional === true);
  }, [preferencesOpen, consent]);

  if (!preferencesOpen) return null;

  return (
    <Modal
      open={preferencesOpen}
      title="Cookie settings"
      size={560}
      onClose={closePreferences}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={closePreferences}>
            Cancel
          </Button>
          <Button size="sm" onClick={() => savePreferences({ analytics, functional })}>
            Save preferences
          </Button>
        </>
      }
    >
      <p className="cookie-prefs__intro">
        Choose what FUTURE XY may store on this device. Essential storage is always on because the
        site cannot work without it.
      </p>

      <ul className="cookie-prefs">
        <li className="cookie-prefs__item">
          <div>
            <p className="cookie-prefs__name">Essential</p>
            <p className="cookie-prefs__desc">
              Security and basic functionality, such as keeping the admin dashboard signed in.
            </p>
          </div>
          <span className="cookie-prefs__locked">Always on</span>
        </li>

        <li className="cookie-prefs__item">
          <div>
            <p className="cookie-prefs__name" id="pref-analytics-label">
              Analytics
            </p>
            <p className="cookie-prefs__desc">
              Anonymous page views, referring site, device category and approximate country, so we can
              see which pages are useful. Raw records are kept for up to {config.retentionDays} days
              and IP addresses for {config.ipRetentionDays} days.
            </p>
          </div>
          <label className="cookie-switch">
            <input
              type="checkbox"
              checked={analytics}
              aria-labelledby="pref-analytics-label"
              onChange={(event) => setAnalytics(event.target.checked)}
            />
            <span aria-hidden="true" />
          </label>
        </li>

        <li className="cookie-prefs__item">
          <div>
            <p className="cookie-prefs__name" id="pref-functional-label">
              Functional preferences
            </p>
            <p className="cookie-prefs__desc">
              Remembers optional choices on this browser, such as keeping one visit grouped in a
              single session. No personal data is stored.
            </p>
          </div>
          <label className="cookie-switch">
            <input
              type="checkbox"
              checked={functional}
              aria-labelledby="pref-functional-label"
              onChange={(event) => setFunctional(event.target.checked)}
            />
            <span aria-hidden="true" />
          </label>
        </li>
      </ul>

      <label className="cookie-prefs__optout">
        <input
          type="checkbox"
          checked={optedOut}
          onChange={(event) => setOptOut(event.target.checked)}
        />
        Never track this browser, even if analytics is allowed (useful for the site owner).
      </label>

      <p className="cookie-prefs__note">
        You can change these settings at any time from the footer of any page. See the{' '}
        <Link to="/cookie-policy" onClick={closePreferences}>
          Cookie Policy
        </Link>{' '}
        for details.
      </p>
    </Modal>
  );
}
