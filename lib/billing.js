// Monthly billing: what the client should pay each month vs what they paid.
// Pure functions – used by both the API and the UI.

export const BILL_TYPES = ['Maintenance', 'Boosting', 'Posts', 'Videos'];
export const ALLOC_TYPES = [...BILL_TYPES, 'Other'];

const LEGACY_TYPES = {
  Maintenance: 'Maintenance',
  Boosting: 'Boosting',
  'Post Editing': 'Posts',
  'Video Editing': 'Videos',
};

const num = (v) => Number(v) || 0;
const round2 = (v) => Math.round(v * 100) / 100;

export function monthKey(d) {
  const x = d ? new Date(d) : new Date();
  return isNaN(x) ? null : x.toISOString().slice(0, 7); // "YYYY-MM"
}

export function monthLabel(key) {
  if (!key) key = monthKey();
  const [y, m] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function nextMonth(key) {
  let [y, m] = key.split('-').map(Number);
  m += 1;
  if (m > 12) { m = 1; y += 1; }
  return `${y}-${String(m).padStart(2, '0')}`;
}

export function paymentMonth(p) {
  return p.month || monthKey(p.date || p.createdAt) || monthKey();
}

// How a payment is divided. Anything not divided yet is "Unallocated".
export function paymentSplit(p) {
  const amount = num(p.amount);
  const allocs = (p.allocations || [])
    .filter((a) => num(a.amount) > 0)
    .map((a) => ({ type: a.type, amount: num(a.amount) }));
  if (!allocs.length && p.type) return [{ type: LEGACY_TYPES[p.type] || 'Other', amount }];
  const used = allocs.reduce((t, a) => t + a.amount, 0);
  if (amount - used > 0.005) allocs.push({ type: 'Unallocated', amount: round2(amount - used) });
  return allocs;
}

const bucket = () => ({ Maintenance: 0, Boosting: 0, Posts: 0, Videos: 0, Other: 0, Unallocated: 0 });

function finish(r) {
  r.due.total = BILL_TYPES.reduce((t, k) => t + r.due[k], 0);
  r.paid.total = Object.keys(r.paid).filter((k) => k !== 'total').reduce((t, k) => t + r.paid[k], 0);
  r.balance = round2(r.due.total - r.paid.total); // > 0 client owes, < 0 paid extra
  if (r.due.total === 0 && r.paid.total === 0) r.status = 'empty';
  else if (r.balance <= 0.005) r.status = r.balance < -0.005 ? 'advance' : 'paid';
  else r.status = r.paid.total > 0 ? 'partial' : 'unpaid';
  return r;
}

// One row per month, newest first.
export function buildStatement(project, { now = new Date(), excludePaymentId } = {}) {
  const rows = new Map();
  const row = (k) => {
    if (!rows.has(k)) rows.set(k, { month: k, due: bucket(), paid: bucket() });
    return rows.get(k);
  };

  for (const [list, type] of [[project.posts, 'Posts'], [project.videos, 'Videos']]) {
    for (const it of list || []) {
      const r = row(monthKey(it.date || it.createdAt) || monthKey(now));
      r.due[type] += num(it.price);
      r.due.Boosting += num(it.boostingCost);
    }
  }

  for (const p of project.payments || []) {
    if (excludePaymentId && String(p._id) === String(excludePaymentId)) continue;
    const r = row(paymentMonth(p));
    for (const a of paymentSplit(p)) r.paid[a.type] = (r.paid[a.type] || 0) + a.amount;
  }

  // Monthly maintaining fee: every month from the start month
  // up to this month (active projects) or the last month with records (paused/completed).
  const fee = num(project.monthlyFee);
  if (fee > 0) {
    const keys = [...rows.keys()].sort();
    const start = project.startDate ? monthKey(project.startDate) : keys[0] || monthKey(project.createdAt) || monthKey(now);
    let end = (project.status || 'active') === 'active' ? monthKey(now) : keys.at(-1) || start;
    if (keys.length && keys.at(-1) > end) end = keys.at(-1);
    if (end < start) end = start;
    for (let k = start; k <= end; k = nextMonth(k)) row(k).due.Maintenance += fee;
  }

  return [...rows.values()].map(finish).sort((a, b) => b.month.localeCompare(a.month));
}

// Fill a payment in this order: Maintenance → Boosting → Posts → Videos, leftover → Other.
export function autoSplit(amount, monthRow) {
  let left = num(amount);
  const out = [];
  for (const t of BILL_TYPES) {
    const need = monthRow ? Math.max(0, monthRow.due[t] - monthRow.paid[t]) : 0;
    const take = Math.min(left, need);
    if (take > 0.005) {
      out.push({ type: t, amount: round2(take) });
      left -= take;
    }
  }
  if (left > 0.005) out.push({ type: 'Other', amount: round2(left) });
  return out;
}
