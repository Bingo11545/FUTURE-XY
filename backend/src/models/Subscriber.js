import mongoose from 'mongoose';
import crypto from 'node:crypto';

const subscriberSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true, unique: true, index: true },
    status: {
      type: String,
      enum: ['pending', 'subscribed', 'unsubscribed'],
      default: 'pending',
      index: true,
    },
    verificationTokenHash: { type: String, default: null, select: false },
    verificationExpiresAt: { type: Date, default: null },
    subscribedAt: { type: Date, default: null },
    verifiedAt: { type: Date, default: null },
    unsubscribedAt: { type: Date, default: null },
    unsubscribeTokenHash: { type: String, default: null, select: false },
    consentedAt: { type: Date, default: null },
    meta: {
      ip: String,
      userAgent: String,
      source: String,
    },
  },
  { timestamps: true },
);

subscriberSchema.index({ status: 1, createdAt: -1 });
subscriberSchema.index({ verificationTokenHash: 1 }, { sparse: true });
subscriberSchema.index({ unsubscribeTokenHash: 1 }, { sparse: true });

export const SubscriberModel =
  mongoose.models.Subscriber ?? mongoose.model('Subscriber', subscriberSchema);

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function generateToken() {
  return crypto.randomBytes(32).toString('base64url');
}