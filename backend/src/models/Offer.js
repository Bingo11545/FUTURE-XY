import mongoose from 'mongoose';

const offerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    subtitle: { type: String, trim: true, maxlength: 200, default: '' },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    badge: { type: String, trim: true, maxlength: 40, default: '' },
    price: { type: Number, min: 0, default: null },
    currency: { type: String, default: 'ETB' },
    period: { type: String, trim: true, maxlength: 40, default: '' },
    points: { type: [String], default: [] },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    ctaLabel: { type: String, trim: true, maxlength: 60, default: 'Order via Telegram' },
    startsAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
    featured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

offerSchema.index({ isActive: 1, expiresAt: 1 });

export const OfferModel = mongoose.models.Offer ?? mongoose.model('Offer', offerSchema);
