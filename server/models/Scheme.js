import mongoose from 'mongoose';

const eligibilityItemSchema = new mongoose.Schema(
  {
    criteria: { type: String, required: true, trim: true },
    condition: { type: String, required: true, trim: true },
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

const Scheme = mongoose.model('Scheme', schemeSchema);

export default Scheme;
