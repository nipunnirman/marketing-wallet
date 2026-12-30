const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY || 'Rs.';

export function money(n) {
  const v = Number(n) || 0;
  const s = Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: 2 });
  return `${v < 0 ? '-' : ''}${CURRENCY} ${s}`;
}

export function fmtDate(d) {
  if (!d) return '—';
  const date = new Date(d);
  if (isNaN(date)) return '—';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function toInputDate(d) {
  if (!d) return '';
  const date = new Date(d);
  return isNaN(date) ? '' : date.toISOString().slice(0, 10);
}

// Today / this month on the user's own clock (not UTC)
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const thisMonth = () => today().slice(0, 7);

export function monthLabel(key) {
  const [y, m] = String(key || '').split('-').map(Number);
  if (!y || !m) return '—';
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}
