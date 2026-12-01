import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    action: { type: String, required: true, trim: true, maxlength: 80, index: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null, index: true },
    actorEmail: { type: String, trim: true, maxlength: 200, default: '' },
    role: { type: String, trim: true, maxlength: 40, default: '' },
    ip: { type: String, trim: true, maxlength: 60, default: '' },
    userAgent: { type: String, trim: true, maxlength: 300, default: '' },
    method: { type: String, trim: true, maxlength: 10, default: '' },
    path: { type: String, trim: true, maxlength: 300, default: '' },
    status: { type: Number, default: 0 },
    meta: { type: mongoose.Schema.Types.Mixed, default: null },

    /** Hash chain: each entry commits to the hash of the previous one. */
    prevHash: { type: String, trim: true, maxlength: 64, default: '' },
    hash: { type: String, trim: true, maxlength: 64, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// Security events are retained for 180 days, then expire automatically.
auditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 180 });

export const AuditLogModel = mongoose.models.AuditLog ?? mongoose.model('AuditLog', auditLogSchema);
