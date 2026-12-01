import mongoose from 'mongoose';

/**
 * Single settings document. Environment variables provide the starting values;
 * an owner can adjust them in the dashboard without a redeploy.
 */
const analyticsSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'analytics' },
    enabled: { type: Boolean, default: true },
    consentRequired: { type: Boolean, default: true },
    sessionTimeoutMinutes: { type: Number, default: 30, min: 5, max: 240 },
    rawRetentionDays: { type: Number, default: 90, min: 7, max: 365 },
    ipRetentionDays: { type: Number, default: 30, min: 1, max: 365 },
    /** IPs that are never recorded — used to exclude the owner or office. */
    excludedIps: { type: [String], default: [] },
    updatedBy: { type: String, default: '' },
  },
  { timestamps: true },
);

export const AnalyticsSettingsModel =
  mongoose.models.AnalyticsSettings ?? mongoose.model('AnalyticsSettings', analyticsSettingsSchema);
