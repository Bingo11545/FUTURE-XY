/** Lightweight skeleton blocks for loading states (no fake data, no spinners). */
export function Skeleton({ className = '', width, height }) {
  return (
    <span
      className={`skeleton${className ? ` ${className}` : ''}`}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <div className="skeleton-card__media">
        <Skeleton className="skeleton--circle" width="54px" height="54px" />
      </div>
      <div className="skeleton-card__body">
        <Skeleton width="34%" height="9px" />
        <Skeleton width="72%" height="15px" />
        <Skeleton width="100%" height="10px" />
        <Skeleton width="86%" height="10px" />
        <Skeleton width="44%" height="17px" />
        <div className="skeleton-card__actions">
          <Skeleton width="100%" height="32px" />
          <Skeleton width="100%" height="32px" />
        </div>
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 3 }) {
  return (
    <div className="grid grid--3 product-grid" role="status" aria-live="polite" aria-busy="true">
      <span className="visually-hidden">Loading products…</span>
      {Array.from({ length: count }, (_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  );
}
