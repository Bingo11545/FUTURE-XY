import mongoose from 'mongoose';

/**
 * Every suspicious or security-relevant request lands here: it powers the
 * Security Center feed, detection thresholds and the IP detail history.
 * Only coarse metadata is stored — never bodies, cookies or tokens.
 */
const securityEventSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
      index: true,
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'low',
      index: true,
    },
    /** What the system did about it: observe, throttle, block, or escalate. */
    action: {
      type: String,
      enum: ['none', 'monitor', 'throttle', 'block', 'review', 'allow'],
      default: 'monitor',
    },
    ip: { type: String, trim: true, maxlength: 60, default: '', index: true },
    country: { type: String, trim: true, maxlength: 2, default: '' },
    method: { type: String, trim: true, maxlength: 10, default: '' },
    path: { type: String, trim: true, maxlength: 300, default: '' },
    statusCode: { type: Number, default: 0 },
    userAgent: { type: String, trim: true, maxlength: 300, default: '' },
    description: { type: String, trim: true, maxlength: 300, default: '' },

    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    adminEmail: { type: String, trim: true, maxlength: 200, default: '' },

    /** Small structured context (counts, matched pattern); never request bodies. */
    meta: { type: mongoose.Schema.Types.Mixed, default: null },

    /** Level 4 events wait for an administrator to acknowledge them. */
    requiresReview: { type: Boolean, default: false, index: true },
    handled: { type: Boolean, default: false, index: true },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    handledByEmail: { type: String, trim: true, maxlength: 200, default: '' },
    handledAt: { type: Date, default: null },
    handleNote: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: true } },
);

securityEventSchema.index({ createdAt: -1 });
securityEventSchema.index({ ip: 1, createdAt: -1 });
securityEventSchema.index({ type: 1, createdAt: -1 });
securityEventSchema.index({ severity: 1, createdAt: -1 });
// Raw events are kept for a year; aggregates and audit logs outlive them.
securityEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 365 });

export const SecurityEventModel =
  mongoose.models.SecurityEvent ?? mongoose.model('SecurityEvent', securityEventSchema);
