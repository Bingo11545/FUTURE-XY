import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Alert,
  Badge,
  Button,
  Input,
  Spinner,
  TelegramButton,
  Textarea,
  WhatsAppButton,
  formatBirr,
  isValid,
  orderDefaults,
  orderSchema,
  telegramLink,
  validateValues,
  PRODUCT_AVAILABILITY_MAP,
} from '@futurexy/shared';
import { productService, orderService } from '../services/productService.js';
import { clientEnv } from '../config/env.js';
import { productNode } from '../seo/structuredData.js';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { ProductGlyph } from '../components/cards/ProductGlyph.jsx';

export function ProductDetailsPage() {
  const { slug } = useParams();

  const { data: product, loading, error, reload } = useApi(
    (signal) => productService.bySlug(slug),
    [slug],
  );

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [values, setValues] = useState(orderDefaults);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [feedback, setFeedback] = useState('');
  const [reference, setReference] = useState('');

  const packages = useMemo(
    () => (product?.packages ?? []).filter((item) => item.isActive !== false),
    [product],
  );

  useEffect(() => {
    setSelectedIndex(0);
    setStatus('idle');
    setFeedback('');
    setReference('');
  }, [slug]);

  const productUrl = product && clientEnv.siteUrl ? `${clientEnv.siteUrl}/products/${product.slug}` : '';

  usePageMeta({
    title: product?.seoTitle || product?.name || 'Digital product',
    description: product?.seoDescription || product?.shortDescription || '',
    keywords: product ? [product.name, product.category, 'FUTURE XY'] : undefined,
    image: product?.image || undefined,
    noindex: Boolean(!loading && (error || !product)),
    breadcrumbs: product
      ? [
          { name: 'Home', path: '/' },
          { name: 'Digital Products', path: '/products' },
          { name: product.name, path: `/products/${product.slug}` },
        ]
      : undefined,
    structuredData: product ? productNode(clientEnv.siteUrl, product, productUrl) : null,
  });

  if (loading) return <div className="container" style={{ paddingBlock: 80 }}><Spinner label="Loading product…" /></div>;

  if (error || !product) {
    return (
      <div className="container" style={{ paddingBlock: 80 }}>
        <Alert tone="error" title="Product unavailable">
          {error?.message ?? 'This product could not be found.'}{' '}
          <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={reload}>
            Try again
          </button>
        </Alert>
        <div style={{ marginTop: 20 }}>
          <Link className="ui-btn ui-btn--secondary ui-btn--sm" to="/products">
            Back to products
          </Link>
        </div>
      </div>
    );
  }

  const availability = PRODUCT_AVAILABILITY_MAP[product.availability] ?? PRODUCT_AVAILABILITY_MAP['on-request'];
  const selected = packages[selectedIndex] ?? null;
  const selectedPrice = selected?.price ?? product.priceFrom ?? null;

  const update = (event) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => (previous[name] ? { ...previous, [name]: undefined } : previous));
  };

  const orderMessage = (ref) =>
    [
      'Hello FUTURE XY! I would like to order:',
      `Product: ${product.name}`,
      `Package: ${selected?.label ?? 'Not selected'}`,
      `Price: ${selectedPrice === null ? 'to be confirmed' : formatBirr(selectedPrice)}`,
      ref ? `Reference: ${ref}` : '',
      `Name: ${values.customerName}`,
      `My Telegram: ${values.telegram}`,
    ]
      .filter(Boolean)
      .join('\n');

  const submit = async (event) => {
    event.preventDefault();

    const found = validateValues(orderSchema, { ...values, packageLabel: selected?.label ?? '' });
    setErrors(found);
    if (!isValid(found)) return;

    setStatus('submitting');
    setFeedback('');

    try {
      const payload = await orderService.create({
        productSlug: product.slug,
        packageLabel: selected?.label,
        customerName: values.customerName,
        telegram: values.telegram,
        phone: values.phone,
        email: values.email,
        note: values.note,
      });

      setReference(payload.data.reference);
      setStatus('success');
      setFeedback(payload.message);

      // Hand the customer over to Telegram with the order details pre-filled.
      window.open(telegramLink(orderMessage(payload.data.reference)), '_blank', 'noopener');
    } catch (requestError) {
      setStatus('error');
      setFeedback(requestError.message);
      if (Array.isArray(requestError.errors)) {
        setErrors(requestError.errors.reduce((acc, item) => ({ ...acc, [item.field]: item.message }), {}));
      }
    }
  };

  return (
    <>
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link to="/products">Digital Products</Link>
          <span aria-hidden="true">/</span>
          <strong>{product.name}</strong>
        </nav>
      </div>

      <section className="section section--tight product-hero">
        <div className="container product-hero__grid">
          <div>
            <div className="row" style={{ gap: 8 }}>
              <Badge tone="accent">{product.category}</Badge>
              <Badge tone={availability.tone}>{availability.label}</Badge>
            </div>

            <h1 className="product-hero__title">{product.name}</h1>
            {product.highlight ? <p className="product-hero__highlight">{product.highlight}</p> : null}
            <p className="product-hero__lead">{product.description || product.shortDescription}</p>

            <div className="product-hero__price">
              <span>{selectedPrice === null ? 'Contact for price' : formatBirr(selectedPrice)}</span>
              {selected?.duration ? <small> / {selected.duration}</small> : null}
            </div>

            {product.features?.length ? (
              <ul className="service-card__list product-features">
                {product.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="product-hero__media" aria-hidden="true">
            {product.image ? (
              <img src={product.image} alt="" />
            ) : (
              <ProductGlyph product={product} size="lg" />
            )}
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container detail-columns">
          <div className="stack">
            <section className="panel-card">
              <h2 className="panel-card__title">Choose a package</h2>
              {packages.length === 0 ? (
                <p className="muted">Packages are confirmed on Telegram.</p>
              ) : (
                <div className="package-list" role="radiogroup" aria-label="Packages">
                  {packages.map((item, index) => (
                    <button
                      key={item._id ?? item.label}
                      type="button"
                      role="radio"
                      aria-checked={index === selectedIndex}
                      className={`package-option${index === selectedIndex ? ' is-selected' : ''}`}
                      onClick={() => setSelectedIndex(index)}
                    >
                      <span>
                        <strong>{item.label}</strong>
                        {item.description ? <small>{item.description}</small> : null}
                      </span>
                      <span className="package-option__price">
                        {item.price === null || item.price === undefined ? 'Contact for price' : formatBirr(item.price)}
                        {item.duration ? <small>{item.duration}</small> : null}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {product.deliveryInfo ? (
              <section className="panel-card">
                <h2 className="panel-card__title">Delivery &amp; process</h2>
                <p className="muted">{product.deliveryInfo}</p>
              </section>
            ) : null}

            {product.terms ? (
              <section className="panel-card panel-card--muted">
                <h2 className="panel-card__title">Terms &amp; conditions</h2>
                <p className="muted">{product.terms}</p>
              </section>
            ) : null}

            {product.benefits?.length ? (
              <section className="panel-card">
                <h2 className="panel-card__title">Why order through FUTURE XY</h2>
                <ul className="service-card__list">
                  {product.benefits.map((benefit) => (
                    <li key={benefit}>{benefit}</li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          <aside className="order-panel">
            <h2 className="panel-card__title">Order request</h2>
            <p className="form-note" style={{ marginTop: 6 }}>
              This saves a pending request and opens Telegram with the details. Nothing is confirmed
              until FUTURE XY replies.
            </p>

            {status === 'success' ? (
              <div style={{ marginTop: 14 }}>
                <Alert tone="success" title={`Request saved${reference ? ` · ${reference}` : ''}`}>
                  {feedback}
                </Alert>
                <div style={{ marginTop: 12 }}>
                  <TelegramButton
                    block
                    label="Open Telegram again"
                    message={orderMessage(reference)}
                  />
                </div>
              </div>
            ) : null}

            {status === 'error' ? (
              <div style={{ marginTop: 14 }}>
                <Alert tone="error" title="Request not saved">
                  {feedback}
                </Alert>
              </div>
            ) : null}

            <form className="stack" style={{ marginTop: 16 }} onSubmit={submit} noValidate>
              <div className="ui-field">
                <span className="ui-field__label">Selected package</span>
                <p className="package-summary">{selected ? `${selected.label} — ${selectedPrice === null ? 'contact for price' : formatBirr(selectedPrice)}` : 'Choose a package'}</p>
              </div>

              <Input
                id="customerName"
                name="customerName"
                label="Your name"
                required
                value={values.customerName}
                onChange={update}
                error={errors.customerName}
              />
              <Input
                id="telegram"
                name="telegram"
                label="Your Telegram username"
                required
                placeholder="@username"
                value={values.telegram}
                onChange={update}
                error={errors.telegram}
              />
              <Input
                id="phone"
                name="phone"
                type="tel"
                label="Phone"
                hint="Optional"
                value={values.phone}
                onChange={update}
                error={errors.phone}
              />
              <Input
                id="email"
                name="email"
                type="email"
                label="Email"
                hint="Optional"
                value={values.email}
                onChange={update}
                error={errors.email}
              />
              <Textarea
                id="note"
                name="note"
                label="Note"
                rows={3}
                hint="Anything we should know before confirming"
                value={values.note}
                onChange={update}
                error={errors.note}
              />

              <Button type="submit" loading={status === 'submitting'} disabled={status === 'submitting' || !selected}>
                Order via Telegram
              </Button>
              <p className="form-note">
                We never ask for card details, Telegram passwords or TikTok passwords.
              </p>

              {/* Telegram is the primary order channel; WhatsApp is the alternative. */}
              <div className="order-alt">
                <span className="form-note">Prefer WhatsApp? Send the same request there.</span>
                <WhatsAppButton
                  size="sm"
                  label="Ask on WhatsApp"
                  className="order-alt__btn"
                />
              </div>
            </form>
          </aside>
        </div>
      </section>
    </>
  );
}
