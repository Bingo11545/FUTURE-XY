import { useState } from 'react';
import {
  Alert,
  Button,
  Input,
  Select,
  ContactIconLinks,
  Textarea,
  contactDefaults,
  contactSchema,
  isValid,
  validateValues,
} from '@futurexy/shared';
import { api } from '../services/api.js';
import { usePageMeta } from '../hooks/usePageMeta.js';


export function ContactPage() {
  usePageMeta({
    title: 'Contact',
    description:
      'Tell FUTURE XY about your website, marketing or automation project. We reply within one business day.',
    pageType: 'ContactPage',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Contact', path: '/contact' },
    ],
  });

  const [values, setValues] = useState(contactDefaults);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [feedback, setFeedback] = useState('');

  const serviceOptions = [
    'Website Development',
    'Website Maintenance',
    'PWA Development',
    'SEO (Search Engine Optimization)',
    'Mobile App Development',
    'Local SEO',
    'GEO (Generative Engine Optimization)',
    'Digital Marketing',
    'Google Business Profile Setup',
    'Google Ads Management',
    'Telegram Bot Development',
    'Facebook Ads & Boost',
    'Instagram Boost',
    'TikTok Boost',
    'Chrome Extension Development',
    'Desktop Application Development',
  ].map((label) => ({ value: label, label }));

  const update = (event) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => (previous[name] ? { ...previous, [name]: undefined } : previous));
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    const found = validateValues(contactSchema, values);
    setErrors(found);
    if (!isValid(found)) {
      setStatus('idle');
      return;
    }

    setStatus('submitting');
    setFeedback('');

    try {
      const payload = await api.post('/contacts', values);
      setStatus('success');
      setFeedback(payload.message);
      setValues(contactDefaults);
    } catch (error) {
      setStatus('error');
      setFeedback(error.message);
      if (Array.isArray(error.errors)) {
        setErrors(
          error.errors.reduce((acc, item) => ({ ...acc, [item.field]: item.message }), {}),
        );
      }
    }
  };

  return (
    <>
      <header className="page-head">
        <div className="container">
          <span className="eyebrow">Contact</span>
          <h1 className="page-head__title">Tell us what you are building</h1>
          <p className="page-head__lead">
            A short message is enough to start. Include the goal, the current site if there is one,
            and any deadline you are working towards.
          </p>
        </div>
      </header>

      <section className="section">
        <div className="container contact-layout">
          <div>
            {status === 'success' ? (
              <Alert tone="success" title="Message received">
                {feedback}
              </Alert>
            ) : null}

            {status === 'error' ? (
              <Alert tone="error" title="Message not sent">
                {feedback}
              </Alert>
            ) : null}

            <form className="ui-card" style={{ padding: 26, marginTop: status === 'idle' ? 0 : 18 }} onSubmit={onSubmit} noValidate>
              <div className="form-grid">
                <Input
                  id="name"
                  name="name"
                  label="Full name"
                  required
                  autoComplete="name"
                  value={values.name}
                  onChange={update}
                  error={errors.name}
                />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  label="Email"
                  required
                  autoComplete="email"
                  value={values.email}
                  onChange={update}
                  error={errors.email}
                />
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  label="Phone"
                  autoComplete="tel"
                  hint="Optional, but it speeds up a reply"
                  value={values.phone}
                  onChange={update}
                  error={errors.phone}
                />
                <Select
                  id="service"
                  name="service"
                  label="Service"
                  placeholder="Select a service"
                  options={serviceOptions}
                  value={values.service}
                  onChange={update}
                  error={errors.service}
                />
                <Input
                  id="subject"
                  name="subject"
                  label="Subject"
                  required
                  className="span-2"
                  value={values.subject}
                  onChange={update}
                  error={errors.subject}
                />
                <Textarea
                  id="message"
                  name="message"
                  label="Message"
                  required
                  className="span-2"
                  rows={6}
                  value={values.message}
                  onChange={update}
                  error={errors.message}
                />

                <div className="span-2" aria-hidden="true" style={{ position: 'absolute', left: '-9999px' }}>
                  <label htmlFor="website">Website</label>
                  <input
                    id="website"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={values.website}
                    onChange={update}
                  />
                </div>
              </div>

              <div className="form-actions">
                <Button type="submit" loading={status === 'submitting'} disabled={status === 'submitting'}>
                  Send message
                </Button>
                <span className="form-note">We reply within one business day.</span>
              </div>
            </form>
          </div>

          <aside className="stack">
            <div>
              <h2 style={{ fontSize: '1rem' }}>Official contact channels</h2>
              <p className="form-note" style={{ marginTop: 6 }}>
                Support is on Telegram and WhatsApp. The group and channel are for community
                updates.
              </p>
              <div style={{ marginTop: 12 }}>
                <ContactIconLinks />
              </div>
            </div>

            <h2 style={{ fontSize: '1rem' }}>What happens next</h2>
            <ol style={{ margin: '0', paddingLeft: 18, color: 'var(--color-text-secondary)', fontSize: '0.875rem', display: 'grid', gap: 10 }}>
              <li>Your message is stored and flagged unread in the dashboard.</li>
              <li>We reply with questions or a short scope outline.</li>
              <li>If it fits, you receive a written proposal with timeline and price.</li>
            </ol>
          </aside>
        </div>
      </section>
    </>
  );
}
