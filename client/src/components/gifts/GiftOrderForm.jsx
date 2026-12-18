import { useId, useState } from 'react';
import {
  Alert,
  Button,
  GIFT_MUSIC_PREFERENCES,
  GIFT_SERVICES,
  GIFT_THEMES,
  Input,
  Select,
  Textarea,
  WHATSAPP_URL,
  formatBirr,
  giftOrderDefaults,
  giftOrderSchema,
  isValid,
  telegramLink,
  validateValues,
} from '@futurexy/shared';
import { giftOrderService } from '../../services/giftService.js';
import { preparePhoto } from './preparePhoto.js';

const firstPackage = (slug) =>
  GIFT_SERVICES.find((service) => service.slug === slug)?.packages[0]?.label ?? '';

const serviceOptions = GIFT_SERVICES.map((service) => ({ value: service.slug, label: service.title }));
const themeOptions = GIFT_THEMES.map((theme) => ({ value: theme, label: theme }));
const musicOptions = GIFT_MUSIC_PREFERENCES.map((music) => ({ value: music, label: music }));

/**
 * Collects a complete gift brief and saves it as a pending order through the
 * existing order API. The selected package price always comes from the shared
 * catalog, never from the browser.
 */
export function GiftOrderForm({ defaultGiftSlug }) {
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const initialSlug =
    GIFT_SERVICES.find((service) => service.slug === defaultGiftSlug)?.slug ?? GIFT_SERVICES[0].slug;

  const [values, setValues] = useState({
    ...giftOrderDefaults,
    giftSlug: initialSlug,
    packageLabel: firstPackage(initialSlug),
  });
  const [photo, setPhoto] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [feedback, setFeedback] = useState('');
  const [reference, setReference] = useState('');

  const service = GIFT_SERVICES.find((item) => item.slug === values.giftSlug) ?? GIFT_SERVICES[0];
  const packageOptions = service.packages.map((item) => ({
    value: item.label,
    label: `${item.label} — ${formatBirr(item.price)}`,
  }));
  const selectedPackage =
    service.packages.find((item) => item.label === values.packageLabel) ?? service.packages[0];

  const update = (event) => {
    const { name, value } = event.target;

    if (name === 'giftSlug') {
      setValues((previous) => ({
        ...previous,
        giftSlug: value,
        packageLabel: firstPackage(value),
      }));
    } else {
      setValues((previous) => ({ ...previous, [name]: value }));
    }

    setErrors((previous) => (previous[name] ? { ...previous, [name]: undefined } : previous));
  };

  const onPhoto = async (event) => {
    const file = event.target.files?.[0];
    setPhotoError('');
    if (!file) {
      setPhoto('');
      return;
    }

    setPhotoBusy(true);
    try {
      setPhoto(await preparePhoto(file));
    } catch (error) {
      setPhoto('');
      setPhotoError(error.message);
    } finally {
      setPhotoBusy(false);
    }
  };

  const chatMessage = (ref) =>
    [
      'Hello FUTURE XY! I would like a personalized digital gift:',
      `Gift: ${service.title}`,
      `Package: ${selectedPackage.label}`,
      `Price: ${formatBirr(selectedPackage.price)}`,
      `For: ${values.recipientName || 'to be confirmed'}`,
      `My name: ${values.customerName || 'to be confirmed'}`,
      `Phone: ${values.phone || 'to be confirmed'}`,
      ref ? `Reference: ${ref}` : '',
    ]
      .filter(Boolean)
      .join('\n');

  const submit = async (event) => {
    event.preventDefault();

    const found = validateValues(giftOrderSchema, values);
    if (photoError) found.photoDataUrl = photoError;
    setErrors(found);
    if (!isValid(found)) return;

    setStatus('submitting');
    setFeedback('');

    try {
      const payload = await giftOrderService.create({ ...values, photoDataUrl: photo });
      setReference(payload.data.reference);
      setStatus('success');
      setFeedback(payload.message);
    } catch (requestError) {
      setStatus('error');
      setFeedback(requestError.message);
      if (Array.isArray(requestError.errors)) {
        setErrors(requestError.errors.reduce((acc, item) => ({ ...acc, [item.field]: item.message }), {}));
      }
    }
  };

  return (
    <div className="gift-order">
      <div className="gift-order__intro">
        <h2 id={`${baseId}-title`}>Customize your gift</h2>
        <p>
          Tell us who the gift is for and how it should feel. You review a preview before it is
          delivered, and the price is confirmed in writing first.
        </p>
      </div>

      {status === 'success' ? (
        <Alert tone="success" title={`Request saved${reference ? ` · ${reference}` : ''}`}>
          {feedback}
          <div className="gift-order__handoff">
            <a
              className="ui-btn ui-btn--primary ui-btn--sm"
              href={`${WHATSAPP_URL}?text=${encodeURIComponent(chatMessage(reference))}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Send details on WhatsApp
            </a>
            <a
              className="ui-btn ui-btn--secondary ui-btn--sm"
              href={telegramLink(chatMessage(reference))}
              target="_blank"
              rel="noopener noreferrer"
            >
              Send on Telegram
            </a>
          </div>
        </Alert>
      ) : null}

      {status === 'error' ? (
        <Alert tone="error" title="Request not saved">
          {feedback}
        </Alert>
      ) : null}

      <form className="gift-order__form" onSubmit={submit} noValidate aria-labelledby={`${baseId}-title`}>
        <div className="gift-order__grid">
          <Select
            id={`${baseId}-gift`}
            name="giftSlug"
            label="Gift service"
            options={serviceOptions}
            value={values.giftSlug}
            onChange={update}
            error={errors.giftSlug}
            required
          />
          <Select
            id={`${baseId}-package`}
            name="packageLabel"
            label="Package"
            options={packageOptions}
            value={values.packageLabel}
            onChange={update}
            error={errors.packageLabel}
            required
          />
          <Input
            id={`${baseId}-customer`}
            name="customerName"
            label="Your name"
            autoComplete="name"
            value={values.customerName}
            onChange={update}
            error={errors.customerName}
            required
          />
          <Input
            id={`${baseId}-phone`}
            name="phone"
            type="tel"
            label="Phone number"
            autoComplete="tel"
            placeholder="+251 9xx xxx xxx"
            value={values.phone}
            onChange={update}
            error={errors.phone}
            required
          />
          <Input
            id={`${baseId}-email`}
            name="email"
            type="email"
            label="Email"
            hint="Optional"
            autoComplete="email"
            value={values.email}
            onChange={update}
            error={errors.email}
          />
          <Input
            id={`${baseId}-recipient`}
            name="recipientName"
            label="Recipient name"
            hint="The name shown in the gift"
            value={values.recipientName}
            onChange={update}
            error={errors.recipientName}
            required
          />
          <Select
            id={`${baseId}-theme`}
            name="theme"
            label="Preferred theme"
            placeholder="Choose a theme"
            options={themeOptions}
            value={values.theme}
            onChange={update}
            error={errors.theme}
          />
          <Select
            id={`${baseId}-music`}
            name="musicPreference"
            label="Music preference"
            placeholder="Choose a music style"
            options={musicOptions}
            value={values.musicPreference}
            onChange={update}
            error={errors.musicPreference}
          />
          <Input
            id={`${baseId}-colors`}
            name="colors"
            label="Preferred colors"
            hint="For example: blush pink and gold"
            value={values.colors}
            onChange={update}
            error={errors.colors}
          />
          <div className="ui-field">
            <label className="ui-field__label" htmlFor={`${baseId}-photo`}>
              Recipient photo
            </label>
            <input
              id={`${baseId}-photo`}
              className="ui-input gift-order__file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onPhoto}
            />
            <p className="form-note">
              Optional. JPG, PNG or WebP. The photo is resized on your device and kept private.
            </p>
            {photoBusy ? <p className="form-note">Preparing the photo…</p> : null}
            {photoError ? <p className="form-note gift-order__error">{photoError}</p> : null}
            {photo ? (
              <img className="gift-order__preview" src={photo} alt="Preview of the selected photo" />
            ) : null}
          </div>

          <Textarea
            id={`${baseId}-message`}
            name="message"
            label="Personal message"
            className="span-2"
            rows={4}
            hint="This is the message the recipient reads. Up to 600 characters."
            value={values.message}
            onChange={update}
            error={errors.message}
            required
          />
          <Textarea
            id={`${baseId}-instructions`}
            name="instructions"
            label="Additional customization instructions"
            className="span-2"
            rows={3}
            hint="Optional. Dates, names, captions or anything else we should know."
            value={values.instructions}
            onChange={update}
            error={errors.instructions}
          />
        </div>

        <div className="gift-order__footer">
          <p className="gift-order__summary">
            <span>{selectedPackage.label}</span>
            <strong>{formatBirr(selectedPackage.price)}</strong>
          </p>
          <Button
            type="submit"
            loading={status === 'submitting'}
            disabled={status === 'submitting' || photoBusy}
          >
            Send gift request
          </Button>
        </div>
        <p className="form-note">
          The request is saved as pending. Nothing is charged here; FUTURE XY confirms the details
          on WhatsApp or Telegram first.
        </p>
      </form>
    </div>
  );
}
