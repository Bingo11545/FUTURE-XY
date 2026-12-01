import mongoose from 'mongoose';

/**
 * One document per analytics session. No name, email, password, form content or
 * cross-site identifier is stored. `ipHash` is a salted hash used only to count
 * unique visitors; the raw IP is kept only while the IP retention window allows
 * it and is then blanked by the maintenance job.
 */
const visitorSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true },
    ip: { type: String, default: '', maxlength: 45 },
    ipHash: { type: String, required: true, maxlength: 64, index: true },

    countryCode: { type: String, default: '', maxlength: 3 },
    region: { type: String, default: '', maxlength: 80 },
    city: { type: String, default: '', maxlength: 80 },
    timezone: { type: String, default: '', maxlength: 60 },

    device: { type: String, default: 'desktop', maxlength: 16 },
    browser: { type: String, default: 'Other', maxlength: 40 },
    os: { type: String, default: 'Other', maxlength: 40 },

    referrerHost: { type: String, default: '', maxlength: 120 },
    source: { type: String, default: 'direct', maxlength: 20 },

    entryPath: { type: String, default: '/', maxlength: 200 },
    exitPath: { type: String, default: '/', maxlength: 200 },
    /** Capped list of distinct paths, newest last; the full timeline lives in page views. */
    pages: { type: [String], default: [] },
    pageViewCount: { type: Number, default: 0 },

    firstSeenAt: { type: Date, default: Date.now },
    lastSeenAt: { type: Date, default: Date.now },
    /** TTL marker: Mongo removes the document once this date passes. */
    purgeAt: { type: Date, required: true },
  },
  { versionKey: false },
);

visitorSchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });
visitorSchema.index({ firstSeenAt: -1 });
visitorSchema.index({ lastSeenAt: -1 });
visitorSchema.index({ ipHash: 1, firstSeenAt: -1 });
visitorSchema.index({ countryCode: 1, lastSeenAt: -1 });

export const AnalyticsVisitorModel =
  mongoose.models.AnalyticsVisitor ?? mongoose.model('AnalyticsVisitor', visitorSchema);
