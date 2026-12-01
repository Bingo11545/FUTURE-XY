import { slugify } from '@futurexy/shared/server';

/** Returns a slug no other document in `model` uses (optionally ignoring one id). */
export async function uniqueSlug(model, desired, excludeId) {
  const base = slugify(desired) || `item-${Date.now().toString(36)}`;
  let candidate = base;
  let counter = 1;

  for (;;) {
    // eslint-disable-next-line no-await-in-loop -- sequential lookups keep the suffix stable.
    const existing = await model.findOne({ slug: candidate }).select('_id').lean();
    const clash = existing && String(existing._id) !== String(excludeId ?? '');
    if (!clash) return candidate;

    counter += 1;
    candidate = `${base}-${counter}`;
  }
}
