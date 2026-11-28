import { buildStatement, paymentSplit, monthKey } from './billing';

const num = (v) => Number(v) || 0;
const sum = (arr, key) => (arr || []).reduce((t, x) => t + num(x[key]), 0);

// All the money numbers for one project.
export function summarize(p, now = new Date()) {
  const posts = p.posts || [];
  const videos = p.videos || [];
  const content = [...posts, ...videos];

  const postsPrice = sum(posts, 'price');
  const videosPrice = sum(videos, 'price');
  const boosting = sum(content, 'boostingCost');
  const editorFees = sum(content, 'editorFee');
  const editorUnpaid = content.filter((x) => !x.editorPaid).reduce((t, x) => t + num(x.editorFee), 0);

  const expensesByCategory = {};
  for (const e of p.expenses || []) {
    const k = e.category || 'Other';
    expensesByCategory[k] = (expensesByCategory[k] || 0) + num(e.amount);
  }
  const expenses = sum(p.expenses, 'amount');

  const receivedByType = {};
  for (const pay of p.payments || []) {
    for (const a of paymentSplit(pay)) receivedByType[a.type] = (receivedByType[a.type] || 0) + a.amount;
  }
  const received = sum(p.payments, 'amount');

  const statement = buildStatement(p, { now });
  const maintenanceDue = statement.reduce((t, r) => t + r.due.Maintenance, 0);
  const billable = statement.reduce((t, r) => t + r.due.total, 0);
  const balance = billable - received;
  const thisMonth = statement.find((r) => r.month === monthKey(now)) || null;

  const costs = editorFees + boosting + expenses;
  const profit = received - costs;

  return {
    postsPrice,
    videosPrice,
    boosting,
    editorFees,
    editorUnpaid,
    expenses,
    expensesByCategory,
    received,
    receivedByType,
    maintenanceDue,
    maintenanceReceived: receivedByType.Maintenance || 0,
    unallocated: receivedByType.Unallocated || 0,
    billable,
    outstanding: Math.max(0, balance),
    advance: Math.max(0, -balance),
    thisMonth,
    costs,
    profit,
  };
}

export function sumSummaries(list) {
  const keys = ['received', 'costs', 'profit', 'outstanding', 'advance', 'editorUnpaid', 'boosting', 'expenses', 'maintenanceReceived', 'unallocated', 'billable'];
  const total = Object.fromEntries(keys.map((k) => [k, 0]));
  for (const s of list) for (const k of keys) total[k] += s[k] || 0;
  return total;
}
