// Shared by the API (to clean input) and the UI (to draw tables and forms).
import { ALLOC_TYPES, monthKey } from './billing';

export const EXPENSE_CATEGORIES = ['Internet', 'AI Tools', 'Software', 'Transport', 'Other'];
export const PROJECT_STATUSES = ['active', 'paused', 'completed'];

const contentFields = [
  { key: 'title', label: 'Name', type: 'text', required: true },
  { key: 'date', label: 'Date', type: 'date' },
  { key: 'editor', label: 'Editor', type: 'text' },
  { key: 'editorFee', label: 'Editor payment', type: 'number', total: true },
  { key: 'editorPaid', label: 'Editor paid?', type: 'bool' },
  { key: 'price', label: 'Price (client)', type: 'number', total: true },
  { key: 'boostingCost', label: 'Boosting cost', type: 'number', total: true },
];

export const SECTIONS = {
  posts: { label: 'Posts', singular: 'post', fields: contentFields },
  videos: { label: 'Videos', singular: 'video', fields: contentFields },
  expenses: {
    label: 'Expenses',
    singular: 'expense',
    fields: [
      { key: 'date', label: 'Date', type: 'date' },
      { key: 'category', label: 'Category', type: 'select', options: EXPENSE_CATEGORIES },
      { key: 'description', label: 'Description', type: 'text' },
      { key: 'amount', label: 'Amount', type: 'number', total: true, required: true },
    ],
  },
  payments: {
    label: 'Client payments',
    short: 'Payments',
    singular: 'payment',
    fields: [
      { key: 'date', label: 'Date received', type: 'date' },
      { key: 'month', label: 'For month', type: 'month' },
      { key: 'amount', label: 'Amount', type: 'number', total: true, required: true },
      { key: 'allocations', label: 'Split', type: 'allocations' },
      { key: 'note', label: 'Note', type: 'text' },
    ],
  },
};

function cast(type, v) {
  switch (type) {
    case 'number': {
      const n = Number(v);
      return Number.isFinite(n) ? n : 0;
    }
    case 'bool':
      return v === true || v === 'true';
    case 'date':
      return v ? new Date(v) : null;
    case 'month':
      return /^\d{4}-\d{2}$/.test(String(v || '')) ? String(v) : '';
    case 'allocations':
      return Array.isArray(v)
        ? v
            .map((a) => ({ type: ALLOC_TYPES.includes(a?.type) ? a.type : 'Other', amount: Number(a?.amount) || 0 }))
            .filter((a) => a.amount > 0)
        : [];
    default:
      return v == null ? '' : String(v).trim();
  }
}

// Keep only known fields and convert them to the right type.
export function sanitizeEntry(section, body = {}, partial = false) {
  const config = SECTIONS[section];
  const out = {};
  for (const f of config.fields) {
    if (!(f.key in body)) continue;
    out[f.key] = cast(f.type, body[f.key]);
  }
  if (section === 'payments' && !partial && !out.month) out.month = monthKey(out.date || new Date());
  if (!partial) {
    for (const f of config.fields) {
      if (!f.required) continue;
      const v = out[f.key];
      if (v === undefined || v === '' || (f.type === 'number' && !v)) {
        const err = new Error(`${f.label} is required`);
        err.status = 400;
        throw err;
      }
    }
  }
  return out;
}

const projectFields = {
  name: 'text',
  client: 'text',
  contact: 'text',
  status: 'text',
  monthlyFee: 'number',
  startDate: 'date',
  notes: 'text',
};

export function pickProject(body = {}) {
  const out = {};
  for (const [key, type] of Object.entries(projectFields)) {
    if (key in body) out[key] = cast(type, body[key]);
  }
  return out;
}
