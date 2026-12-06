import { useState } from 'react';
import { api, ApiClientError } from '../services/api.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function NewsletterSection() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (status === 'loading' || submitted) return;

    const normalized = email.trim().toLowerCase();
    if (!EMAIL_RE.test(normalized) || normalized.length > 254) {
      setStatus('error');
      setMessage('Please enter a valid email address.');
      return;
    }

    setStatus('loading');
    setMessage('');

    try {
      const response = await api.post('/newsletter/subscribe', { email: normalized });
      setStatus('success');
      setMessage(response?.message || 'Check your inbox to verify your subscription.');
      setEmail('');
      setSubmitted(true);
    } catch (error) {
      setStatus('error');
      const detail =
        error instanceof ApiClientError && Array.isArray(error.errors) && error.errors.length > 0
          ? error.errors[0].message
          : null;
      setMessage(
        error instanceof ApiClientError
          ? detail || error.message
          : 'Something went wrong. Please try again.',
      );
    }
  };

  return (
    <section className="newsletter" aria-labelledby="newsletter-title">
      <div className="container">
        <div className="newsletter__panel">
          <div className="newsletter__copy">
            <span className="eyebrow">Newsletter</span>
            <h2 id="newsletter-title" className="newsletter__title">
              Stay Connected with FUTURE XY.
            </h2>
            <p className="newsletter__lead">
              Subscribe to receive technology news, new digital services, product announcements, platform improvements and exclusive updates.
            </p>
            <p className="newsletter__consent">
              By subscribing, you agree to receive FUTURE XY updates and confirm that you have read our{' '}
              <a href="/privacy-policy">Privacy Policy</a>. You can unsubscribe at any time.
            </p>
          </div>

          <form className="newsletter__form" onSubmit={handleSubmit} noValidate>
            <label className="sr-only" htmlFor="newsletter-email">
              Email address
            </label>
            <input
              id="newsletter-email"
              className="newsletter__input"
              type="email"
              name="email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@company.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={status === 'loading' || submitted}
              required
              aria-invalid={status === 'error'}
            />
            <button
              type="submit"
              className="newsletter__button"
              disabled={status === 'loading' || submitted}
            >
              {submitted ? 'Subscribed' : status === 'loading' ? 'Subscribing…' : 'Subscribe'}
            </button>

            {message ? (
              <p
                className={`newsletter__message newsletter__message--${status}`}
                role={status === 'error' ? 'alert' : 'status'}
                aria-live="polite"
              >
                {message}
              </p>
            ) : null}
          </form>
        </div>
      </div>
    </section>
  );
}