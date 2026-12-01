import mongoose from 'mongoose';
import {
  DEFAULT_CURRENCY,
  PRODUCT_AVAILABILITY_VALUES,
  PRODUCT_CATEGORIES,
  PUBLISH_STATUSES,
} from '@futurexy/shared/server';

const packageSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 120 },
    price: { type: Number, min: 0, default: null },
    duration: { type: String, trim: true, maxlength: 80, default: '' },
    description: { type: String, trim: true, maxlength: 400, default: '' },
    isDefault: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { _id: true },
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    category: { type: String, enum: PRODUCT_CATEGORIES, default: 'Other' },
    icon: { type: String, default: 'package' },
    shortDescription: { type: String, required: true, trim: true, maxlength: 260 },
    description: { type: String, default: '', trim: true },
    /** Optional promo headline, e.g. the Amharic TikTok line. */
    highlight: { type: String, trim: true, maxlength: 200, default: '' },
    image: { type: String, trim: true, default: '' },
    features: { type: [String], default: [] },
    benefits: { type: [String], default: [] },

    priceFrom: { type: Number, min: 0, default: null },
    currency: { type: String, default: DEFAULT_CURRENCY },
    packages: { type: [packageSchema], default: [] },

    availability: {
      type: String,
      enum: PRODUCT_AVAILABILITY_VALUES,
      default: 'on-request',
    },
    deliveryInfo: { type: String, trim: true, maxlength: 1200, default: '' },
    terms: { type: String, trim: true, maxlength: 2000, default: '' },

    featured: { type: Boolean, default: false },
    status: { type: String, enum: PUBLISH_STATUSES, default: 'draft' },
    order: { type: Number, default: 0 },

    seoTitle: { type: String, trim: true, maxlength: 120 },
    seoDescription: { type: String, trim: true, maxlength: 320 },
  },
  { timestamps: true },
);

productSchema.index({ status: 1, order: 1 });
productSchema.index({ status: 1, featured: 1 });
productSchema.index({ category: 1, status: 1 });

export const ProductModel = mongoose.models.Product ?? mongoose.model('Product', productSchema);
