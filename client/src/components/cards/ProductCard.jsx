import { Link } from 'react-router-dom';
import {
  Badge,
  PRODUCT_AVAILABILITY_MAP,
  TelegramButton,
  formatPriceLabel,
  telegramLink,
} from '@futurexy/shared';
import { ProductGlyph } from './ProductGlyph.jsx';
import { TiltCard } from '../fx/TiltCard.jsx';

export function formatProductPrice(product) {
  const active = (product.packages ?? []).filter((item) => item.isActive !== false);
  const priced = active.find((item) => item.price !== null && item.price !== undefined);
  if (priced) return formatPriceLabel(priced.price, priced.duration);
  return formatPriceLabel(product.priceFrom ?? null);
}

export function ProductCard({ product }) {
  const availability = PRODUCT_AVAILABILITY_MAP[product.availability] ?? PRODUCT_AVAILABILITY_MAP['on-request'];
  const orderMessage = `Hello FUTURE XY! I would like to order:\nProduct: ${product.name}\nPrice: ${formatProductPrice(product)}`;

  return (
    <TiltCard as="article" className="product-card">
      <div className="product-card__media">
        {product.image ? (
          <img src={product.image} alt={product.name} loading="lazy" />
        ) : (
          <ProductGlyph product={product} />
        )}
        <Badge tone={availability.tone}>{availability.label}</Badge>
      </div>

      <div className="product-card__body">
        <span className="product-card__category">{product.category}</span>
        <h3 className="product-card__title">{product.name}</h3>
        <p className="product-card__text">{product.shortDescription}</p>

        <div className="product-card__price">{formatProductPrice(product)}</div>

        <div className="product-card__actions">
          <Link className="ui-btn ui-btn--secondary ui-btn--sm" to={`/products/${product.slug}`}>
            View Details
          </Link>
          <TelegramButton
            className="ui-btn--sm"
            label="Order via Telegram"
            size="sm"
            message={orderMessage}
            showHandle={false}
          />
        </div>
      </div>
    </TiltCard>
  );
}

export { telegramLink };
