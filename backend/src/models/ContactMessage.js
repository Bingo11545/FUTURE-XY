import mongoose from 'mongoose';
import { CONTACT_STATUSES } from '@futurexy/shared/server';

const contactMessageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, trim: true, maxlength: 40 },
    subject: { type: String, required: true, trim: true, maxlength: 140 },
    service: { type: String, trim: true, maxlength: 80 },
    message: { type: String, required: true, trim: true, maxlength: 4000 },
    status: { type: String, enum: CONTACT_STATUSES, default: 'unread' },
    source: { type: String, default: 'contact-form' },
    meta: {
      ip: String,
      userAgent: String,
    },
  },
  { timestamps: true },
);

contactMessageSchema.index({ status: 1, createdAt: -1 });
contactMessageSchema.index({ createdAt: -1 });

export const ContactMessageModel =
  mongoose.models.ContactMessage ?? mongoose.model('ContactMessage', contactMessageSchema);
