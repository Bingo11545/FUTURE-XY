import mongoose from 'mongoose';
import { CONTACT_STATUSES } from '@futurexy/shared/server';

const contactMessageSchema = new mongoose.Schema(
  {
    referenceId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, trim: true, maxlength: 40 },
    subject: { type: String, required: true, trim: true, maxlength: 140 },
    service: { type: String, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 4000 },
    status: { type: String, enum: CONTACT_STATUSES, default: CONTACT_STATUSES[0], index: true },
    source: { type: String, default: 'contact-form' },
    adminNotes: { type: String, trim: true, maxlength: 4000, default: '' },
    notificationStatus: { type: String, enum: ['pending', 'sent', 'failed'], default: 'pending', index: true },
    notificationError: { type: String, trim: true, maxlength: 500, default: '' },
    notificationAttemptedAt: { type: Date, default: null },
    confirmationStatus: { type: String, enum: ['pending', 'sent', 'failed', 'skipped'], default: 'pending' },
    confirmationError: { type: String, trim: true, maxlength: 500, default: '' },
    meta: {
      ip: String,
      userAgent: String,
    },
  },
  { timestamps: true },
);

contactMessageSchema.index({ status: 1, createdAt: -1 });
contactMessageSchema.index({ createdAt: -1 });
contactMessageSchema.index({ service: 1, createdAt: -1 });

export const ContactMessageModel =
  mongoose.models.ContactMessage ?? mongoose.model('ContactMessage', contactMessageSchema);