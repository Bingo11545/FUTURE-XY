import mongoose from 'mongoose';

/**
 * One record per block or trust entry. Expired blocks stay in the collection so
 * the admin keeps a history; the guard only loads rows whose status is active
 * and whose expiry is in the future.
 */
const ipRuleSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['block', 'trust'], required: true, index: true },
    /** Canonical address or CIDR, e.g. `203.0.113.7` or `2001:db8::/32`. */
    value: { type: String, required: true, trim: true, maxlength: 60 },
    ipType: { type: String, enum: ['ipv4', 'ipv6'], required: true },
    isRange: { type: Boolean, default: false },
    /** Numeric range boundaries, stored as decimal strings (BigInt-safe). */
    rangeStart: { type: String, required: true },
    rangeEnd: { type: String, required: true },
    prefix: { type: Number, default: null },

    /** Approximate country reported by the CDN at creation time (never exact). */
    country: { type: String, trim: true, maxlength: 2, default: '' },
    reason: { type: String, trim: true, maxlength: 200, default: '' },
    note: { type: String, trim: true, maxlength: 1000, default: '' },
    source: { type: String, enum: ['manual', 'auto'], default: 'manual' },

    status: { type: String, enum: ['active', 'expired', 'removed'], default: 'active', index: true },
    /** null means permanent. */
    expiresAt: { type: Date, default: null, index: true },
    /** Set when a temporary block lapses, so history stays readable. */
    expiredAt: { type: Date, default: null },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    createdByEmail: { type: String, trim: true, maxlength: 200, default: '' },
    removedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    removedByEmail: { type: String, trim: true, maxlength: 200, default: '' },
    removedAt: { type: Date, default: null },
    removeReason: { type: String, trim: true, maxlength: 200, default: '' },

    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'SecurityEvent', default: null },

    hitCount: { type: Number, default: 0 },
    lastHitAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// The guard reads active blocks on every cache refresh.
ipRuleSchema.index({ kind: 1, status: 1, expiresAt: 1 });
ipRuleSchema.index({ kind: 1, value: 1 });
ipRuleSchema.index({ createdAt: -1 });
ipRuleSchema.index({ status: 1, expiresAt: 1 });

export const IPRuleModel = mongoose.models.IPRule ?? mongoose.model('IPRule', ipRuleSchema);
