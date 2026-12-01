import mongoose from 'mongoose';

/**
 * Small per-day rollup. Raw page views expire on the raw-retention schedule,
 * while these counters keep long-range traffic charts working without keeping
 * personal data. They hold no identifier of any kind.
 */
const dailySchema = new mongoose.Schema(
  {
    date: { type: String, required: true, unique: true, maxlength: 10 },
    sessions: { type: Number, default: 0 },
    pageViews: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false },
);

dailySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AnalyticsDailyModel =
  mongoose.models.AnalyticsDaily ?? mongoose.model('AnalyticsDaily', dailySchema);
