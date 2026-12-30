// Shared by the API (to clean input) and the UI (to draw tables and forms).

export const SECTIONS = {
  payments: {
    label: 'Payment',
    singular: 'payment',
    fields: [
      { key: 'date', label: 'Date received', type: 'date' },
      { key: 'amount', label: 'Amount', type: 'number', total: true, required: true },
      { key: 'note', label: 'Note', type: 'text' },
    ],
  },
  adCosts: {
    label: 'Ad cost',
    singular: 'ad cost',
    fields: [
      { key: 'date', label: 'Date', type: 'date' },
      { key: 'name', label: 'What was boosted', type: 'text' },
      { key: 'amount', label: 'Boosting cost', type: 'number', total: true, required: true },
    ],
  },
  postCosts: {
    label: 'Post creating cost',
    singular: 'post',
    fields: [
      { key: 'date', label: 'Date', type: 'date' },
      { key: 'name', label: 'Post name', type: 'text' },
      { key: 'type', label: 'Type', type: 'select', options: ['Post', 'Video', 'Other'] },
      { key: 'amount', label: 'Creating cost', type: 'number', total: true, required: true },
    ],
  },
};

export const isSection = (s) => Object.hasOwn(SECTIONS, s);

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

function cast(field, v) {
  switch (field.type) {
    case 'number': {
      if (v === '' || v == null) return 0;
      const n = Number(v);
      if (!Number.isFinite(n)) throw badRequest(`${field.label} must be a number`);
      return n;
    }
    case 'date':
      return v ? new Date(v) : null;
    default:
      return v == null ? '' : String(v).trim();
  }
}

// Keep only known fields and convert them to the right type.
export function sanitizeEntry(section, body = {}, partial = false) {
  const out = {};
  for (const f of SECTIONS[section].fields) {
    if (f.key in body) out[f.key] = cast(f, body[f.key]);
    // Every required field here is an amount, so 0 counts as missing
    if (f.required && (!partial || f.key in body) && !out[f.key]) throw badRequest(`${f.label} is required`);
  }
  return out;
}

const PROJECT_FIELDS = [
  { key: 'name', label: 'Project name', type: 'text' },
  { key: 'month', label: 'Month', type: 'text' },
  { key: 'managementCost', label: 'Management cost', type: 'number' },
  { key: 'notes', label: 'Notes', type: 'text' },
];

export function pickProject(body = {}) {
  const out = {};
  for (const f of PROJECT_FIELDS) if (f.key in body) out[f.key] = cast(f, body[f.key]);
  return out;
}
