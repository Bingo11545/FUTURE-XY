import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert,
  Badge,
  SupportButtons,
  TelegramButton,
  formatPriceLabel,
  TELEGRAM_USERNAME,
} from '@futurexy/shared';
import { productService, offerService } from '../services/productService.js';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { ProductCard } from '../components/cards/ProductCard.jsx';
import { ProductGridSkeleton } from '../components/ui/Skeleton.jsx';

function OfferCard({ offer }) {
  return (
    <article className="offer-card">
      <div>
        {offer.badge ? <Badge tone="accent">{offer.badge}</Badge> : null}
        <h3 className="offer-card__title">{offer.title}</h3>
        {offer.subtitle ? <p className="offer-card__subtitle">{offer.subtitle}</p> : null}
        <p className="offer-card__price">{formatPriceLabel(offer.price, offer.period)}</p>
        {offer.points?.length ? (
          <ul className="offer-card__points">
            {offer.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="offer-card__actions">
        <TelegramButton
          label="Order via Telegram"
          message={`Hello FUTURE XY! I am interested in: ${offer.title} (${formatPriceLabel(offer.price, offer.period)})`}
        />
        {offer.product ? (
          <Link className="ui-btn ui-btn--ghost ui-btn--sm" to={`/products/${offer.product.slug}`}>
            View details
          </Link>
        ) : null}
      </div>
    </article>
  );
}

export function ProductsPage() {
  usePageMeta({
    title: 'Digital Products & Subscriptions',
    description:
      'Telegram Premium, Telegram Stars, TikTok Coins and internet bundles purchased for you by FUTURE XY. Order assistance on Telegram.',
    keywords: [
      'digital products',
      'Telegram Premium',
      'Telegram Stars',
      'TikTok Coins',
      'FUTURE XY products',
    ],
    pageType: 'CollectionPage',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Digital Products', path: '/products' },
    ],
  });

  const [category, setCategory] = useState('All');

  const { data: products, loading, error, reload } = useApi(
    (signal) => productService.list({ limit: 48 }).then((payload) => payload.data),
    [],
  );
  const { data: offers } = useApi((signal) => offerService.live(), []);

  const categories = useMemo(() => {
    const set = new Set((products ?? []).map((product) => product.category));
    return ['All', ...set];
  }, [products]);

  const visible = (products ?? []).filter(
    (product) => category === 'All' || product.category === category,
  );

  return (
    <>
      <header className="page-head page-head--products">
        <div className="container">
          <span className="eyebrow">Division B · Digital products</span>
          <h1 className="page-head__title">Digital Products & Subscriptions</h1>
          <p className="page-head__lead">
            Access supported digital subscriptions, coins, and purchasing assistance through FUTURE XY.
            Choose a package, then confirm price and delivery with us on Telegram before paying.
          </p>
          <div className="page-head__actions">
            <SupportButtons />
            <Badge tone="success">No international card needed</Badge>
          </div>
        </div>
      </header>

      {offers?.length ? (
        <section className="section section--tight">
          <div className="container">
            <div className="section__head">
              <div>
                <span className="eyebrow">Current offers</span>
                <h2 className="section__title">Bundles available this month</h2>
              </div>
            </div>
            <div className="offer-grid">
              {offers.map((offer) => (
                <OfferCard key={offer._id} offer={offer} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="section section--tight">
        <div className="container">
          {loading ? <ProductGridSkeleton count={visible.length || 3} /> : null}

          {error ? (
            <Alert tone="error" title="Products could not be loaded">
              {error.message}{' '}
              <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={reload}>
                Try again
              </button>
            </Alert>
          ) : null}

          {!loading && !error ? (
            <>
              {(products ?? []).length > 0 ? (
                <div className="filters-row">
                  {categories.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className="ui-pagination__btn"
                      aria-current={item === category ? 'page' : undefined}
                      onClick={() => setCategory(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              ) : null}

              {visible.length > 0 ? (
                <div className="grid grid--3 product-grid">
                  {visible.map((product) => (
                    <ProductCard key={product.slug} product={product} />
                  ))}
                </div>
              ) : (
                <p className="empty">
                  {(products ?? []).length === 0
                    ? 'No products are published yet.'
                    : 'No products are published in this category yet.'}
                </p>
              )}
            </>
          ) : null}
        </div>
      </section>

      <section className="section section--bordered">
        <div className="container">
          <div className="assist-grid">
            <div>
              <span className="eyebrow">How it works</span>
              <h2 className="section__title">Purchasing assistance, explained plainly</h2>
              <p className="section__lead" style={{ marginTop: 14 }}>
                FUTURE XY helps customers who do not have a Mastercard or another eligible
                international payment card. We purchase supported products on your behalf through our
                own payment method where the provider allows it.
              </p>
              <p className="form-note" style={{ marginTop: 14 }}>
                FUTURE XY is not affiliated with, endorsed by, or an official partner of Mastercard,
                Bybit, Telegram or TikTok. We never ask for your card details, and never for your
                Telegram or TikTok password.
              </p>
              <div style={{ marginTop: 18 }}>
                <SupportButtons size="sm" />
              </div>
            </div>

            <ol className="steps-list">
              <li>
                <strong>Choose a product and package</strong>
                <span>Every package shows its price in ETB, or “contact for price” when it varies.</span>
              </li>
              <li>
                <strong>Send the request on Telegram</strong>
                <span>Your request is recorded as pending; nothing is confirmed until we reply.</span>
              </li>
              <li>
                <strong>We confirm availability and price</strong>
                <span>Conditions, delivery time and provider terms are confirmed in writing.</span>
              </li>
              <li>
                <strong>Payment is arranged, then delivery</strong>
                <span>Delivery is completed by {TELEGRAM_USERNAME} once the order is confirmed.</span>
              </li>
            </ol>
          </div>
        </div>
      </section>
    </>
  );
}
