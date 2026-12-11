const mongoose = require('mongoose');

const { Schema } = mongoose;

const sectionSchema = new Schema(
  {
    id: { type: String, required: true },
    type: { type: String, enum: ['about', 'schedule', 'speakers', 'sponsors', 'venue', 'faq', 'contact'], required: true },
    title: { type: String, default: '' },
    isVisible: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    content: { type: Schema.Types.Mixed, default: {} },
  },
  { _id: false, id: false }
);

const formFieldSchema = new Schema(
  {
    fieldId: { type: String, required: true },
    label: { type: String, required: [true, 'Every form field needs a label'], trim: true },
    type: {
      type: String,
      enum: ['text', 'textarea', 'email', 'phone', 'number', 'select', 'radio', 'checkbox', 'date'],
      default: 'text',
    },
    required: { type: Boolean, default: false },
    options: { type: [String], default: [] },
    placeholder: { type: String, default: '' },
  },
  { _id: false }
);

const landingPageConfigSchema = new Schema(
  {
    theme: {
      primaryColor: { type: String, default: '#4f46e5' },
      backgroundColor: { type: String, default: '#ffffff' },
      fontFamily: { type: String, default: 'Inter' },
      template: { type: String, enum: ['modern', 'classic'], default: 'modern' },
    },
    hero: {
      headline: { type: String, default: '' },
      subheadline: { type: String, default: '' },
      highlights: { type: [String], default: [] },
    },
    sections: { type: [sectionSchema], default: [] },
  },
  { _id: false }
);

const eventSchema = new Schema(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    title: { type: String, required: [true, 'Event title is required'], trim: true, maxlength: 150 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, trim: true },
    category: { type: String, trim: true },
    date: { type: Date },
    startTime: { type: String },
    endTime: { type: String },
    mode: { type: String, enum: ['online', 'offline'], default: 'offline' },
    venue: { type: String, trim: true },
    organizerName: { type: String, trim: true },
    contactEmail: { type: String, trim: true },
    contactPhone: { type: String, trim: true },
    bannerUrl: { type: String, default: '' },
    logoUrl: { type: String, default: '' },
    status: { type: String, enum: ['draft', 'published', 'closed', 'cancelled'], default: 'draft' },
    maxCapacity: { type: Number, min: 0, default: 0 }, // 0 = no overall limit
    registeredCount: { type: Number, default: 0 }, // atomic counter used to enforce maxCapacity
    registrationStart: { type: Date },
    registrationEnd: { type: Date },
    landingPageConfig: { type: landingPageConfigSchema, default: () => ({}) },
    formFields: { type: [formFieldSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Event', eventSchema);
