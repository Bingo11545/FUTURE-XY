import mongoose from 'mongoose';

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    /**
     * `owner` is the super admin. The others are least-privilege roles mapped
     * to explicit permissions in security/permissions.js.
     */
    role: {
      type: String,
      enum: ['owner', 'admin', 'editor', 'support', 'viewer'],
      default: 'owner',
    },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },

    /**
     * Bumped on password change. Every JWT carries the version it was issued
     * with, so all old cookies stop working immediately.
     */
    tokenVersion: { type: Number, default: 0 },

    /** Brute-force protection: misses lock the account for a configurable time. */
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },

    passwordChangedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const AdminModel = mongoose.models.Admin ?? mongoose.model('Admin', adminSchema);
