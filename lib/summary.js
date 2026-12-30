// All the money maths. Used by both the API and the UI.
//
//   Total income = management cost of every project
//
// Ad cost and post creating cost are spent for the client and charged back
// as they are, so there is no profit in them and they never change the total.

const num = (v) => Number(v) || 0;
const sum = (arr) => (arr || []).reduce((t, x) => t + num(x.amount), 0);
const round2 = (v) => Math.round(v * 100) / 100;

export function summarize(p) {
  const management = num(p.managementCost);
  const adCost = round2(sum(p.adCosts));
  const postCost = round2(sum(p.postCosts));
  const payment = round2(sum(p.payments));
  const bill = round2(management + adCost + postCost); // what the client should pay
  const balance = round2(bill - payment); // > 0 client owes, < 0 client paid extra
  return { management, adCost, postCost, payment, bill, owes: Math.max(0, balance), extra: Math.max(0, -balance) };
}

const KEYS = ['management', 'adCost', 'postCost', 'payment', 'bill', 'owes', 'extra'];

export function sumSummaries(list) {
  return Object.fromEntries(KEYS.map((k) => [k, round2(list.reduce((t, s) => t + num(s[k]), 0))]));
}
