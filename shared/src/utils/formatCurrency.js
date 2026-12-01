export function formatCurrency(amount, currency = 'USD', locale = 'en-US') {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return '';

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: numeric % 1 === 0 ? 0 : 2,
  }).format(numeric);
}

export function formatNumber(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return '0';
  return new Intl.NumberFormat('en-US').format(numeric);
}

/** Product prices are stored in Birr: 1700 -> "1,700 ETB". */
export function formatBirr(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return '';
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(numeric)} ETB`;
}

/** "1,700 ETB / month" or "Contact for price" when no price is set. */
export function formatPriceLabel(amount, period) {
  if (amount === null || amount === undefined || amount === '') return 'Contact for price';
  const price = formatBirr(amount);
  return period ? `${price} / ${period}` : price;
}
