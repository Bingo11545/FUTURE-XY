export const SEVERITY_TONES = {
  low: 'neutral',
  medium: 'warning',
  high: 'danger',
  critical: 'danger',
};

export const SEVERITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

export const EVENT_LABELS = {
  'auth.login.success': 'Admin signed in',
  'auth.login.failed': 'Failed sign-in',
  'auth.login.locked': 'Locked account sign-in',
  'auth.login.new_ip': 'Sign-in from new address',
  'auth.password.changed': 'Password changed',
  'access.unauthorized': 'Unauthorized access attempt',
  'access.forbidden': 'Permission denied',
  'scan.path': 'Endpoint scanning',
  'injection.pattern': 'Injection attempt',
  'request.malformed': 'Malformed request',
  'bot.detected': 'Automated client',
  'rate_limit.exceeded': 'Rate limit triggered',
  'ip.blocked': 'Blocked address request',
  'ip.unblocked': 'IP unblocked',
  'ip.auto_blocked': 'IP blocked automatically',
  'ip.trusted': 'IP added to trusted list',
  'session.revoked': 'Session revoked',
  'security.settings_changed': 'Security settings changed',
  'security.review_required': 'Escalated event',
  'server.error': 'Server error',
  'data.export': 'Data exported',
  'data.delete': 'Data deleted',
};

export const ACTION_LABELS = {
  none: 'None',
  monitor: 'Monitored',
  throttle: 'Throttled',
  block: 'Blocked',
  review: 'Needs review',
  allow: 'Allowed',
};

export const ACTION_TONES = {
  none: 'neutral',
  monitor: 'neutral',
  throttle: 'warning',
  block: 'danger',
  review: 'danger',
  allow: 'success',
};

export const DURATIONS = [
  { value: '15m', label: '15 minutes' },
  { value: '1h', label: '1 hour' },
  { value: '6h', label: '6 hours' },
  { value: '24h', label: '24 hours' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: 'permanent', label: 'Permanent' },
];

export function eventLabel(type) {
  return EVENT_LABELS[type] ?? type;
}

export function timeLeft(expiresAt) {
  if (!expiresAt) return 'Permanent';
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return 'Expired';
  const minutes = Math.floor(ms / 60000);
  if (minutes < 60) return `${minutes} min left`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours} h left`;
  return `${Math.floor(hours / 24)} days left`;
}

export const STATUS_LABELS = {
  active: 'Active',
  expired: 'Expired',
  removed: 'Removed',
};

export const STATUS_TONES = {
  active: 'danger',
  expired: 'neutral',
  removed: 'neutral',
};
