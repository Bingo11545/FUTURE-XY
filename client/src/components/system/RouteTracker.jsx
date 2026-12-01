import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackPageView } from '../../analytics/tracker.js';
import { useCookieConsent } from '../../app/providers/ConsentProvider.jsx';

/**
 * Records client-side route changes. Mounted inside the router and below the
 * consent provider, so it sees the final path and the title set by usePageMeta.
 */
export function RouteTracker() {
  const location = useLocation();
  const { trackingAllowed, consent, ready } = useCookieConsent();

  useEffect(() => {
    // Wait for the analytics config, otherwise a returning visitor's first view
    // would be skipped while the request is still in flight.
    if (!ready || !trackingAllowed) return;

    // Child page effects run before this one, so document.title is already updated.
    trackPageView({
      path: location.pathname,
      title: document.title,
      allowed: trackingAllowed,
      functional: consent?.functional === true,
    });
  }, [ready, location.pathname, trackingAllowed, consent?.functional]);

  return null;
}
