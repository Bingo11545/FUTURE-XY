/** Builds a compact page window: 1 … 4 5 6 … 20 */
function pageWindow(page, totalPages, span = 1) {
  const pages = new Set([1, totalPages, page]);
  for (let index = page - span; index <= page + span; index += 1) {
    if (index >= 1 && index <= totalPages) pages.add(index);
  }

  const sorted = [...pages].sort((a, b) => a - b);
  const withGaps = [];
  sorted.forEach((value, index) => {
    if (index > 0 && value - sorted[index - 1] > 1) withGaps.push('gap');
    withGaps.push(value);
  });
  return withGaps;
}

export function Pagination({ page = 1, totalPages = 1, onChange, className = '' }) {
  if (totalPages <= 1) return null;

  const items = pageWindow(page, totalPages);

  return (
    <nav className={`ui-pagination ${className}`.trim()} aria-label="Pagination">
      <button
        type="button"
        className="ui-pagination__btn"
        onClick={() => onChange?.(page - 1)}
        disabled={page <= 1}
      >
        Previous
      </button>

      {items.map((item, index) =>
        item === 'gap' ? (
          <span key={`gap-${index}`} aria-hidden="true" style={{ padding: '0 4px', color: 'var(--color-text-dim)' }}>
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            className="ui-pagination__btn"
            aria-current={item === page ? 'page' : undefined}
            onClick={() => onChange?.(item)}
          >
            {item}
          </button>
        ),
      )}

      <button
        type="button"
        className="ui-pagination__btn"
        onClick={() => onChange?.(page + 1)}
        disabled={page >= totalPages}
      >
        Next
      </button>
    </nav>
  );
}
