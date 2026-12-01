import mongoose from 'mongoose';

/**
 * A single page view. Query strings, fragments and form values never reach this
 * model: only the normalised path and the page title are stored.
 */
const pageViewSchema = new mongoose.Schema(
  {
    visitor: { type: mongoose.Schema.Types.ObjectId, ref: 'AnalyticsVisitor', required: true, index: true },
    sessionId: { type: String, required: true, maxlength: 32 },
    path: { type: String, required: true, maxlength: 200 },
    title: { type: String, default: '', maxlength: 120 },

    device: { type: String, default: 'desktop', maxlength: 16 },
    browser: { type: String, default: 'Other', maxlength: 40 },
    os: { type: String, default: 'Other', maxlength: 40 },
    countryCode: { type: String, default: '', maxlength: 3 },
    source: { type: String, default: 'direct', maxlength: 20 },

    occurredAt: { type: Date, required: true, default: Date.now },
    purgeAt: { type: Date, required: true },
  },
  { versionKey: false },
);

pageViewSchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });
pageViewSchema.index({ occurredAt: -1 });
pageViewSchema.index({ path: 1, occurredAt: -1 });
pageViewSchema.index({ sessionId: 1, occurredAt: 1 });

export const AnalyticsPageViewModel =
  mongoose.models.AnalyticsPageView ?? mongoose.model('AnalyticsPageView', pageViewSchema);
