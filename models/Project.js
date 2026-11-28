import mongoose from 'mongoose';

const { Schema } = mongoose;

// A post or a video
const contentSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    date: Date,
    editor: { type: String, trim: true },
    editorFee: { type: Number, default: 0 },
    editorPaid: { type: Boolean, default: false },
    price: { type: Number, default: 0 },
    boostingCost: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const expenseSchema = new Schema(
  {
    date: Date,
    category: { type: String, default: 'Other' },
    description: { type: String, trim: true },
    amount: { type: Number, required: true, default: 0 },
  },
  { timestamps: true }
);

// How one client payment is divided (Maintenance / Boosting / Posts / Videos / Other)
const allocationSchema = new Schema(
  {
    type: { type: String, required: true },
    amount: { type: Number, default: 0 },
  },
  { _id: false }
);

// Money received from the client
const paymentSchema = new Schema(
  {
    date: Date,
    month: { type: String, match: /^\d{4}-\d{2}$/ }, // which month this payment is for, "YYYY-MM"
    amount: { type: Number, required: true, default: 0 },
    allocations: {
      type: [allocationSchema],
      default: [],
      validate: {
        validator(list) {
          const used = (list || []).reduce((t, a) => t + (Number(a.amount) || 0), 0);
          return used <= (Number(this.amount) || 0) + 0.005;
        },
        message: 'The split is more than the payment amount',
      },
    },
    type: String, // old single-type payments (before splitting existed)
    note: { type: String, trim: true },
  },
  { timestamps: true }
);

const projectSchema = new Schema(
  {
    name: { type: String, required: [true, 'Project name is required'], trim: true },
    client: { type: String, trim: true },
    contact: { type: String, trim: true },
    status: { type: String, enum: ['active', 'paused', 'completed'], default: 'active' },
    monthlyFee: { type: Number, default: 0 }, // agreed maintaining fee per month
    startDate: Date,
    notes: { type: String, trim: true },
    posts: [contentSchema],
    videos: [contentSchema],
    expenses: [expenseSchema],
    payments: [paymentSchema],
  },
  { timestamps: true }
);

export default mongoose.models.Project || mongoose.model('Project', projectSchema);
