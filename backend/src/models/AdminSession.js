import mongoose from 'mongoose';

/**
 * Server-side session registry. The JWT carries a `jti` that must match an
 * active row here, which makes per-session revocation possible without
 * invalidating every other signed-in device.
 */
const adminSessionSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true, index: true },
    adminEmail: { type: String, trim: true, maxlength: 200, default: '' },
    role: { type: String, trim: true, maxlength: 40, default: '' },

    ip: { type: String, trim: true, maxlength: 60, default: '' },
    country: { type: String, trim: true, maxlength: 2, default: '' },
    city: { type: String, trim: true, maxlength: 120, default: '' },
    userAgent: { type: String, trim: true, maxlength: 300, default: '' },
    browser: { type: String, trim: true, maxlength: 40, default: '' },
    os: { type: String, trim: true, maxlength: 40, default: '' },
    device: { type: String, trim: true, maxlength: 20, default: '' },

    createdAt: { type: Date, default: Date.now },
    lastSeenAt: { type: Date, default: Date.now, index: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    revokedReason: { type: String, trim: true, maxlength: 120, default: '' },
    revokedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    revokedByEmail: { type: String, trim: true, maxlength: 200, default: '' },
    /** Session history is kept briefly after expiry, then removed. */
    purgeAt: { type: Date, required: true },
  },
  { versionKey: false },
);

adminSessionSchema.index({ admin: 1, revokedAt: 1, expiresAt: -1 });
adminSessionSchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });

export const AdminSessionModel =
  mongoose.models.AdminSession ?? mongoose.model('AdminSession', adminSessionSchema);
