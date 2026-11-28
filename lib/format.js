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
