import { parseIpRule } from '../../utils/ipAddress.js';
import { DURATIONS } from '../../security/blocks.js';
import { ApiError } from '../../utils/ApiError.js';

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

/** A tiny, explicit validator: no schema library, no coercion surprises. */
export function validateBlockPayload(body) {
  const errors = [];
  const payload = isPlainObject(body) ? body : {};

  const value = String(payload.value ?? '').trim();
  if (!value) errors.push({ field: 'value', message: 'Enter an IP address or CIDR range' });
  else if (!parseIpRule(value)) {
    errors.push({ field: 'value', message: 'Enter a valid IPv4, IPv6 address or CIDR range' });
  }

  const duration = String(payload.duration ?? '24h');
  if (!(duration in DURATIONS)) {
    errors.push({ field: 'duration', message: 'Choose a block duration' });
  }

  const reason = String(payload.reason ?? '').trim();
  if (reason.length < 3) {
    errors.push({ field: 'reason', message: 'Describe why this address is blocked' });
  }
  if (reason.length > 200) {
    errors.push({ field: 'reason', message: 'Keep the reason under 200 characters' });
  }

  const note = String(payload.note ?? '');
  if (note.length > 1000) {
    errors.push({ field: 'note', message: 'Keep notes under 1000 characters' });
  }

  if (errors.length > 0) throw ApiError.validation('Validation failed', errors);

  return {
    value,
    duration,
    reason,
    note: note.trim(),
    confirmSelfBlock: payload.confirmSelfBlock === true,
  };
}
