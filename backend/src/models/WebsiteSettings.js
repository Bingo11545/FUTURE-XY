import mongoose from 'mongoose';

const socialLinkSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true, maxlength: 60 },
    url: { type: String, required: true, trim: true, maxlength: 400 },
    enabled: { type: Boolean, default: true },
    showOnSite: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { _id: false },
);

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'site' },
    siteName: { type: String, default: 'FUTURE XY' },
    tagline: { type: String, default: 'Building Digital Experiences for the Future.' },
    description: {
      type: String,
      default:
        'FUTURE XY helps businesses grow through modern websites, digital marketing, smart automation, and scalable technology solutions.',
    },
    logo: { type: String, default: '' },
    contact: {
      email: { type: String, default: '' },
      phone: { type: String, default: '' },
      telegram: { type: String, default: '' },
      whatsapp: { type: String, default: '' },
      address: { type: String, default: '' },
    },
    social: {
      telegram: { type: String, default: '' },
      instagram: { type: String, default: '' },
      linkedin: { type: String, default: '' },
      github: { type: String, default: '' },
      x: { type: String, default: '' },
    },
    /** Official channels managed from Dashboard → Settings. */
    socialLinks: { type: [socialLinkSchema], default: [] },
    seo: {
      titleTemplate: { type: String, default: '%s | FUTURE XY' },
      description: { type: String, default: '' },
      ogImage: { type: String, default: '/og-default.jpg' },
    },
  },
  { timestamps: true },
);

export const WebsiteSettingsModel =
  mongoose.models.WebsiteSettings ?? mongoose.model('WebsiteSettings', settingsSchema);
