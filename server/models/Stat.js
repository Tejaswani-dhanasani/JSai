import mongoose from 'mongoose';

const statSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'global' },
    questionsAnswered: { type: Number, required: true, default: 0 },
  },
  { timestamps: true }
);

const Stat = mongoose.model('Stat', statSchema);

export default Stat;
