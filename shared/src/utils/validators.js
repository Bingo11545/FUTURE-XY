/**
 * One validation engine for the public forms and the API request bodies.
 * Rule maps live in shared/src/schemas and are consumed by both sides.
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isEmail = (value) => EMAIL_PATTERN.test(String(value ?? '').trim());

export const hasValue = (value) => {
  if (value === null || value === undefined) return false;
  return String(value).trim().length > 0;
};

export const minLength = (value, length) => String(value ?? '').trim().length >= length;
export const maxLength = (value, length) => String(value ?? '').trim().length <= length;
export const isPhone = (value) => /^[+()\d\s-]{5,25}$/.test(String(value ?? '').trim());

/**
 * Validates values against a field rule map.
 * Rules: { required, email, phone, minLength: { value, message }, maxLength }
 * Returns { field: 'message' }; an empty object means valid.
 */
export function validateValues(schema, values = {}) {
  const errors = {};

  for (const [field, rules] of Object.entries(schema)) {
    const value = values[field];

    if (rules.required && !hasValue(value)) {
      errors[field] = rules.required === true ? 'This field is required' : rules.required;
      continue;
    }

    if (!hasValue(value)) continue;

    if (rules.email && !isEmail(value)) {
      errors[field] = rules.email === true ? 'Enter a valid email address' : rules.email;
      continue;
    }

    if (rules.phone && !isPhone(value)) {
      errors[field] = rules.phone === true ? 'Enter a valid phone number' : rules.phone;
      continue;
    }

    if (rules.minLength && !minLength(value, rules.minLength.value)) {
      errors[field] = rules.minLength.message;
      continue;
    }

    if (rules.maxLength && !maxLength(value, rules.maxLength.value)) {
      errors[field] = rules.maxLength.message;
    }
  }

  return errors;
}

export const isValid = (errors) => Object.keys(errors).length === 0;
