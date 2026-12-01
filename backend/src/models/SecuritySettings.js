import mongoose from 'mongoose';

/**
 * Single document that controls the security posture. Values are validated
 * server-side and only the owner may change them.
 */
const securitySettingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'security' },

    // IP control
    ipBlockingEnabled: { type: Boolean, default: true },
    autoBlockEnabled: { type: Boolean, default: true },
    /** Number of matching detections inside the window before an auto-block. */
    autoBlockThreshold: { type: Number, min: 3, max: 200, default: 5 },
    autoBlockWindowMinutes: { type: Number, min: 5, max: 1440, default: 15 },
    /** Duration of an automatic block; never permanent. */
    autoBlockMinutes: { type: Number, min: 5, max: 1440, default: 60 },
    /** Escalate to admin review after this many auto-blocks for one address. */
    autoBlockEscalationCount: { type: Number, min: 2, max: 20, default: 3 },

    // Authentication
    failedLoginThreshold: { type: Number, min: 3, max: 20, default: 5 },
    loginLockMinutes: { type: Number, min: 5, max: 1440, default: 15 },
    progressiveDelayEnabled: { type: Boolean, default: true },
    loginRateLimit: { type: Number, min: 5, max: 100, default: 10 },

    // General traffic
    generalRateLimit: { type: Number, min: 60, max: 2000, default: 400 },
    uploadRateLimit: { type: Number, min: 5, max: 200, default: 30 },
    requestTimeoutSeconds: { type: Number, min: 5, max: 120, default: 20 },
    maxUrlLength: { type: Number, min: 128, max: 2048, default: 512 },

    // Sessions
    sessionHours: { type: Number, min: 1, max: 168, default: 8 },
    adminSessionIdleMinutes: { type: Number, min: 15, max: 1440, default: 120 },

    // Alerts and detection
    securityAlertsEnabled: { type: Boolean, default: true },
    monitorPublicTraffic: { type: Boolean, default: true },
    botProtectionEnabled: { type: Boolean, default: true },
    /** Addresses/CIDRs never auto-blocked (NAT, offices, monitoring). */
    trustedCidrs: { type: [String], default: [] },
    /** Paths exempt from automatic blocking (health checks etc.). */
    allowlistedPaths: { type: [String], default: [] },

    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
    updatedByEmail: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { timestamps: true },
);

export const SecuritySettingsModel =
  mongoose.models.SecuritySettings ?? mongoose.model('SecuritySettings', securitySettingsSchema);
