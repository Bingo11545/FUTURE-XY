import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Input,
  Spinner,
  SocialIcon,
  Textarea,
  isValidHttpUrl,
} from '@futurexy/shared';
import { adminService } from '../services/adminService.js';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';

const CHANNEL_LABELS = {
  telegramContact: 'Telegram support (customer support conversation)',
  whatsapp: 'WhatsApp support',
  telegramGroup: 'Telegram group (community)',
  telegramChannel: 'Telegram channel (announcements)',
  tiktok: 'TikTok profile',
  x: 'X (Twitter) profile',
  facebook: 'Facebook page',
  linkedin: 'LinkedIn company page',
};

export function SettingsPage() {
  usePageMeta('Social Media Settings');

  const { data, loading, error, reload } = useApi(
    () => adminService.settings.get().then((payload) => payload.data),
    [],
  );

  const [values, setValues] = useState(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    if (data) setValues({ ...data, socialLinks: data.socialLinks.map((link) => ({ ...link })) });
  }, [data]);

  if (loading || !values) return <Spinner label="Loading settings…" />;
  if (error) {
    return (
      <Alert tone="error" title="Settings could not be loaded">
        {error.message}{' '}
        <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={reload}>
          Try again
        </button>
      </Alert>
    );
  }

  const updateLink = (key, patch) => {
    setValues((previous) => ({
      ...previous,
      socialLinks: previous.socialLinks.map((link) =>
        link.key === key ? { ...link, ...patch } : link,
      ),
    }));
  };

  const save = async (event) => {
    event.preventDefault();
    setStatus('');
    setFieldErrors({});

    const errors = {};
    values.socialLinks.forEach((link) => {
      if (link.url && !isValidHttpUrl(link.url)) {
        errors[link.key] = 'Enter a full http:// or https:// URL';
      }
    });

    if (values.contact.telegram && !isValidHttpUrl(values.contact.telegram)) {
      errors.telegram = 'Enter a full https:// URL';
    }
    if (values.contact.whatsapp && !isValidHttpUrl(values.contact.whatsapp)) {
      errors.whatsapp = 'Enter a full https:// URL';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setStatus('error');
      return;
    }

    setSaving(true);
    setSaveMessage('');
    try {
      await adminService.settings.update({
        siteName: values.siteName,
        tagline: values.tagline,
        description: values.description,
        contact: values.contact,
        socialLinks: values.socialLinks,
      });
      setStatus('saved');
      reload();
    } catch (requestError) {
      setStatus('error');
      setSaveMessage(requestError.message);
      setFieldErrors(
        (requestError.errors ?? []).reduce((acc, item) => ({ ...acc, [item.field]: item.message }), {}),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div>
        <h1 className="page-title">Social Media Settings</h1>
        <p className="page-subtitle">
          The official contact channels. Disabling a link hides it everywhere; “Show on site” hides
          it from the public website only.
        </p>
      </div>

      {status === 'saved' ? <Alert tone="success">Settings saved.</Alert> : null}
      {status === 'error' ? (
        <Alert tone="error">
          {saveMessage || 'Check the highlighted links and save again.'}
        </Alert>
      ) : null}

      <form className="stack" onSubmit={save}>
        <section className="panel">
          <div className="panel__head">
            <h2 className="panel__title">Contact channels</h2>
          </div>
          <div className="panel__body">
            <div className="editor-grid">
              <Input
                id="telegramContact"
                label="Telegram support URL"
                value={values.contact.telegram ?? ''}
                onChange={(event) =>
                  setValues((previous) => ({
                    ...previous,
                    contact: { ...previous.contact, telegram: event.target.value },
                  }))
                }
                error={fieldErrors.telegram}
              />
              <Input
                id="whatsapp"
                label="WhatsApp URL"
                value={values.contact.whatsapp ?? ''}
                onChange={(event) =>
                  setValues((previous) => ({
                    ...previous,
                    contact: { ...previous.contact, whatsapp: event.target.value },
                  }))
                }
                error={fieldErrors.whatsapp}
              />
              <Input
                id="phone"
                label="Phone number"
                hint="Optional, shown in the footer"
                value={values.contact.phone ?? ''}
                onChange={(event) =>
                  setValues((previous) => ({
                    ...previous,
                    contact: { ...previous.contact, phone: event.target.value },
                  }))
                }
              />
              <Input
                id="email"
                label="Email"
                hint="Leave blank to hide it on the website"
                value={values.contact.email ?? ''}
                onChange={(event) =>
                  setValues((previous) => ({
                    ...previous,
                    contact: { ...previous.contact, email: event.target.value },
                  }))
                }
              />
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel__head">
            <h2 className="panel__title">Official social accounts</h2>
            <span className="toolbar__meta">{values.socialLinks.length} links</span>
          </div>
          <div className="panel__body">
            <div className="social-settings">
              {values.socialLinks.map((link) => (
                <div className="social-settings__row" key={link.key}>
                  <div className="social-settings__identity">
                    <span className="social-settings__icon">
                      <SocialIcon name={link.key} size={16} />
                    </span>
                    <div>
                      <p className="table__strong" style={{ margin: 0 }}>
                        {CHANNEL_LABELS[link.key] ?? link.label}
                      </p>
                      <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--color-text-dim)' }}>
                        {link.key}
                      </p>
                    </div>
                  </div>

                  <div className="social-settings__url">
                    <label className="sr-only" htmlFor={`url-${link.key}`}>
                      URL for {link.label}
                    </label>
                    <input
                      id={`url-${link.key}`}
                      className="ui-input"
                      value={link.url}
                      onChange={(event) => updateLink(link.key, { url: event.target.value })}
                      aria-invalid={fieldErrors[link.key] ? 'true' : undefined}
                    />
                    {fieldErrors[link.key] ? (
                      <span className="ui-field__error">{fieldErrors[link.key]}</span>
                    ) : null}
                  </div>

                  <div className="social-settings__toggles">
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={link.enabled !== false}
                        onChange={(event) => updateLink(link.key, { enabled: event.target.checked })}
                      />
                      Enabled
                    </label>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={link.showOnSite !== false}
                        onChange={(event) => updateLink(link.key, { showOnSite: event.target.checked })}
                      />
                      Show on site
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel__head">
            <h2 className="panel__title">Site details</h2>
          </div>
          <div className="panel__body stack">
            <Input
              id="siteName"
              label="Site name"
              value={values.siteName ?? ''}
              onChange={(event) => setValues((previous) => ({ ...previous, siteName: event.target.value }))}
            />
            <Input
              id="tagline"
              label="Tagline"
              value={values.tagline ?? ''}
              onChange={(event) => setValues((previous) => ({ ...previous, tagline: event.target.value }))}
            />
            <Textarea
              id="description"
              label="Description"
              rows={3}
              value={values.description ?? ''}
              onChange={(event) => setValues((previous) => ({ ...previous, description: event.target.value }))}
            />
          </div>
        </section>

        <div className="row">
          <Button type="submit" loading={saving} disabled={saving}>
            Save settings
          </Button>
          <span className="form-note">Links are validated before saving. Only http(s) URLs are accepted.</span>
        </div>
      </form>
    </>
  );
}
