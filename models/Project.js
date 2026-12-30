import mongoose from 'mongoose';

const { Schema } = mongoose;

const amount = { type: Number, required: true, min: [0, 'Amount cannot be negative'], default: 0 };

// Money the client gave us
const paymentSchema = new Schema(
  { date: Date, amount, note: { type: String, trim: true } },
  { timestamps: true }
);

// Boosting only (not every post is boosted, so this is separate from posts)
const adCostSchema = new Schema(
  { date: Date, name: { type: String, trim: true }, amount },
  { timestamps: true }
);

// Making posts / videos
const postCostSchema = new Schema(
  {
    date: Date,
    name: { type: String, trim: true },
    type: { type: String, default: 'Post' },
    amount,
  },
  { timestamps: true }
);

// One project = one client in one month, e.g. "Dharana" / "2026-12"
const projectSchema = new Schema(
  {
    name: { type: String, required: [true, 'Project name is required'], trim: true },
    month: { type: String, required: [true, 'Month is required'], match: [/^\d{4}-(0[1-9]|1[0-2])$/, 'Month is not valid'] },
    managementCost: { type: Number, default: 0, min: [0, 'Management cost cannot be negative'] }, // our income
    notes: { type: String, trim: true },
    payments: [paymentSchema],
    adCosts: [adCostSchema],
    postCosts: [postCostSchema],
  },
  { timestamps: true, collection: 'month_projects' } // the old version used the "projects" collection
);

export default mongoose.models.MonthProject || mongoose.model('MonthProject', projectSchema);
