import mongoose from 'mongoose';

const eligibilityItemSchema = new mongoose.Schema(
  {
    criteria: { type: String, required: true, trim: true },
    condition: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const localizedContentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    benefit: { type: String, required: true, trim: true },
    deliveredBy: { type: String, required: true, trim: true },
    eligibility: { type: [eligibilityItemSchema], required: true },
    documents: { type: [String], required: true },
    ineligibility: { type: [String], default: [] },
    steps: { type: [String], required: true },
  },
  { _id: false }
);

const translationsSchema = new mongoose.Schema(
  {
    te: { type: localizedContentSchema, default: undefined },
    hi: { type: localizedContentSchema, default: undefined },
  },
  { _id: false }
);

const schemeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    category: { type: String, required: true, trim: true, index: true },
    description: { type: String, required: true, trim: true },
    benefit: { type: String, required: true, trim: true },
    deliveredBy: { type: String, required: true, trim: true },
    eligibility: {
      type: [eligibilityItemSchema],
      default: [],
    },
    documents: {
      type: [String],
      default: [],
    },
    ineligibility: {
      type: [String],
      default: [],
    },
    steps: {
      type: [String],
      default: [],
    },
    officialLink: { type: String, required: true, trim: true },
    officialLinks: [
      {
        label: { type: String, required: true, trim: true },
        url: { type: String, required: true, trim: true },
      },
    ],
    sources: [
      {
        label: { type: String, required: true, trim: true },
        url: { type: String, required: true, trim: true },
      },
    ],
    lastUpdated: { type: Date, required: true, default: Date.now },
    maxIncome: { type: Number, default: null },
    categories: {
      type: [String],
      default: ['All'],
    },
    citizenFacing: { type: Boolean, default: true },
    source: { type: String, trim: true },
    sourceSlug: { type: String, trim: true },
    level: { type: String, enum: ['Central', 'State'] },
    sourceCategories: { type: [String], default: undefined },
    tags: { type: [String], default: undefined },
    applicationText: { type: String, default: undefined },
    translations: { type: translationsSchema, default: undefined },
    translationStatus: {
      type: String,
      enum: ['draft', 'reviewed'],
      default: 'draft',
    },
  },
  {
    timestamps: true,
  }
);

schemeSchema.index({
  name: 'text',
  category: 'text',
  description: 'text',
  benefit: 'text',
  deliveredBy: 'text',
});
schemeSchema.index({ sourceSlug: 1 }, { unique: true, sparse: true });

const Scheme = mongoose.model('Scheme', schemeSchema);

export default Scheme;
