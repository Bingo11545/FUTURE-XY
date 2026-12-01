const regionNames = (() => {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' });
  } catch {
    return null;
  }
})();

/** ISO country code to a readable name; unknown stays honestly unknown. */
export function countryName(code) {
  if (!code) return 'Unknown';
  if (code === 'T1') return 'Tor network';
  try {
    return regionNames?.of(code) ?? code;
  } catch {
    return code;
  }
}

export function formatDuration(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  if (total < 60) return `${total}s`;
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  if (minutes < 60) return `${minutes}m ${rest}s`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}

export function locationLabel(visitor = {}) {
  const area = [visitor.city, visitor.region].filter(Boolean).join(', ');
  if (area) return area;
  return countryName(visitor.countryCode);
}

/** Secondary line for tables: the country, only when a city or region is shown above. */
export function locationSecondary(visitor = {}) {
  if (!visitor.city && !visitor.region) return '';
  return visitor.countryCode ? countryName(visitor.countryCode) : '';
}

export const RANGE_PRESETS = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: '7d', label: 'Last 7 days' },
  { key: '30d', label: 'Last 30 days' },
  { key: '90d', label: 'Last 90 days' },
  { key: 'custom', label: 'Custom' },
];

export const SOURCE_LABELS = {
  direct: 'Direct',
  search: 'Search',
  social: 'Social',
  referral: 'Referral',
  internal: 'Internal',
};

export const DEVICE_LABELS = {
  desktop: 'Desktop',
  mobile: 'Mobile',
  tablet: 'Tablet',
};
