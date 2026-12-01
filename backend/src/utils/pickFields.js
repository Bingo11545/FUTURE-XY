/**
 * Copies only allowlisted keys from a request payload. Mass assignment is the
 * reason this exists: a crafted body must never reach a schema field that the
 * endpoint does not explicitly manage (price, reference, handledBy, ...).
 */
export function pickFields(payload = {}, allowed = []) {
  const result = {};
  for (const key of allowed) {
    if (payload[key] !== undefined) result[key] = payload[key];
  }
  return result;
}

/** Trims a string list, drops empty entries and caps the size of the array. */
export function cleanStringList(value, limit = 40) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => String(item ?? '').trim())
    .filter(Boolean)
    .slice(0, limit);
}
