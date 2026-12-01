const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

/** Removes keys that could be interpreted as Mongo operators or paths. */
function clean(value) {
  if (Array.isArray(value)) return value.map(clean);
  if (!isPlainObject(value)) return value;

  const result = {};
  for (const [key, item] of Object.entries(value)) {
    if (key.startsWith('$') || key.includes('.')) continue;
    result[key] = clean(item);
  }
  return result;
}

/**
 * Requests only ever carry plain fields. Dropping `$`-prefixed and dotted keys
 * prevents operator injection without disabling legitimate query operators used
 * inside our own services.
 */
export function sanitizeInput(req, _res, next) {
  if (req.body && isPlainObject(req.body)) req.body = clean(req.body);
  next();
}
