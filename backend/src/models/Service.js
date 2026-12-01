import mongoose from 'mongoose';
import { PUBLISH_STATUSES, SERVICE_CATEGORIES, SERVICE_ICONS } from '@futurexy/shared/server';

const serviceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    summary: { type: String, required: true, trim: true, maxlength: 260 },
    content: { type: String, default: '', trim: true },
    icon: { type: String, enum: SERVICE_ICONS, default: 'code' },
    category: { type: String, enum: SERVICE_CATEGORIES, default: 'Development' },
    features: { type: [String], default: [] },
    benefits: { type: [String], default: [] },
    startingPrice: { type: Number, min: 0, default: null },
    currency: { type: String, default: 'ETB' },
    seoTitle: { type: String, trim: true, maxlength: 120 },
    seoDescription: { type: String, trim: true, maxlength: 320 },
    status: { type: String, enum: PUBLISH_STATUSES, default: 'draft' },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

serviceSchema.index({ status: 1, order: 1 });

export const ServiceModel = mongoose.models.Service ?? mongoose.model('Service', serviceSchema);
