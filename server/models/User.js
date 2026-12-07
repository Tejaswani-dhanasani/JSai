import mongoose from 'mongoose';

const applicationSchema = new mongoose.Schema(
  {
    scheme: { type: mongoose.Schema.Types.ObjectId, ref: 'Scheme', required: true },
    status: {
      type: String,
      enum: ['planning', 'applied', 'under_review', 'approved', 'rejected', 'completed'],
      required: true,
    },
    referenceNumber: { type: String, trim: true, maxlength: 100, default: '' },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 100 },
    state: { type: String, trim: true, maxlength: 100 },
    district: { type: String, trim: true, maxlength: 100 },
    mandal: { type: String, trim: true, maxlength: 100 },
    village: { type: String, trim: true, maxlength: 100 },
    mobileNumber: { type: String, trim: true },
    gender: {
      type: String,
      enum: ['male', 'female', 'non_binary', 'other', 'prefer_not_to_say'],
    },
    age: { type: Number, min: 1, max: 120, validate: Number.isInteger },
    email: { type: String, lowercase: true, trim: true, maxlength: 254, default: undefined },
    passwordHash: { type: String, required: true, select: false },
    savedSchemes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Scheme' }],
    applications: { type: [applicationSchema], default: [] },
  },
  { timestamps: true, autoIndex: false }
);

userSchema.index({ email: 1 }, { unique: true, sparse: true });
userSchema.index({ mobileNumber: 1 }, { unique: true, sparse: true });

export default mongoose.model('User', userSchema);
