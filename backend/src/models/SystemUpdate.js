import mongoose from 'mongoose';

const systemUpdateSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, required: true, trim: true, maxlength: 20000 },
    category: { type: String, trim: true, maxlength: 80, default: 'General' },
    status: { type: String, enum: ['draft', 'published'], default: 'draft', index: true },
    publishedAt: { type: Date, default: null },
    createdBy: { type: String, trim: true, default: '' },
    broadcastStatus: { type: String, enum: ['not_sent', 'sent', 'failed'], default: 'not_sent' },
    broadcastError: { type: String, trim: true, maxlength: 500, default: '' },
    broadcastSentAt: { type: Date, default: null },
    broadcastCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

systemUpdateSchema.index({ status: 1, publishedAt: -1 });

export const SystemUpdateModel =
  mongoose.models.SystemUpdate ?? mongoose.model('SystemUpdate', systemUpdateSchema);