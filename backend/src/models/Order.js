import mongoose from 'mongoose';
import { DEFAULT_CURRENCY, ORDER_STATUSES } from '@futurexy/shared/server';

const orderSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true, index: true },
    customerName: { type: String, required: true, trim: true, maxlength: 80 },
    // Gift orders collect a phone number instead of a Telegram username.
    telegram: {
      type: String,
      trim: true,
      maxlength: 60,
      default: '',
      required: function requiredForProducts() {
        return this.kind !== 'gift';
      },
    },
    phone: { type: String, trim: true, maxlength: 40, default: '' },
    email: { type: String, lowercase: true, trim: true, default: '' },

    /** `product` orders link a Product document; `gift` orders use the shared gift catalog. */
    kind: { type: String, enum: ['product', 'gift'], default: 'product', index: true },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: function requiredForProducts() {
        return this.kind !== 'gift';
      },
    },
    productName: { type: String, required: true, trim: true },
    packageLabel: { type: String, required: true, trim: true },
    price: { type: Number, min: 0, default: null },
    currency: { type: String, default: DEFAULT_CURRENCY },

    status: { type: String, enum: ORDER_STATUSES, default: 'pending' },
    adminNotes: { type: String, trim: true, maxlength: 2000, default: '' },
    customerNote: { type: String, trim: true, maxlength: 1000, default: '' },

    /* Digital gift customization. Never rendered publicly; admin read only. */
    recipientName: { type: String, trim: true, maxlength: 60, default: '' },
    giftDetails: {
      demoSlug: { type: String, trim: true, maxlength: 40, default: '' },
      theme: { type: String, trim: true, maxlength: 60, default: '' },
      colors: { type: String, trim: true, maxlength: 60, default: '' },
      musicPreference: { type: String, trim: true, maxlength: 60, default: '' },
      message: { type: String, trim: true, maxlength: 600, default: '' },
      instructions: { type: String, trim: true, maxlength: 800, default: '' },
      photoDataUrl: { type: String, default: '', select: false },
    },

    source: { type: String, default: 'website' },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
  },
  { timestamps: true },
);

orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });

export const OrderModel = mongoose.models.Order ?? mongoose.model('Order', orderSchema);
