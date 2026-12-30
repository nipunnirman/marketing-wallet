'use client';

import { useState } from 'react';
import { thisMonth } from '@/lib/format';

// Dropdowns, because Safari on Mac has no picker for <input type="month">
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function ProjectForm({ initial = {}, names = [], submitLabel = 'Save', onSubmit, onCancel }) {
  const [form, setForm] = useState({
    name: initial.name || '',
    month: initial.month || thisMonth(),
    managementCost: initial.managementCost ?? '',
    notes: initial.notes || '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [year, month] = form.month.split('-');
  const thisYear = Number(thisMonth().slice(0, 4));
  const years = [...new Set([-2, -1, 0, 1, 2, 3].map((n) => String(thisYear + n)).concat(year))].sort();

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSubmit(form);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card">
      <div className="form-grid">
        <label className="field full">Project name *
          <input value={form.name} onChange={set('name')} required placeholder="e.g. Dharana" list="project-names" />
          <datalist id="project-names">{names.map((n) => <option key={n} value={n} />)}</datalist>
        </label>
        <label className="field">Month *
          <select value={month} onChange={(e) => setForm({ ...form, month: `${year}-${e.target.value}` })}>
            {MONTHS.map((name, i) => <option key={name} value={String(i + 1).padStart(2, '0')}>{name}</option>)}
          </select>
        </label>
        <label className="field">Year *
          <select value={year} onChange={(e) => setForm({ ...form, month: `${e.target.value}-${month}` })}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
        <label className="field">Management cost
          <input type="number" min="0" step="any" value={form.managementCost} onChange={set('managementCost')} placeholder="0" />
        </label>
      </div>
      <label className="field" style={{ marginTop: 10 }}>Notes
        <textarea rows={2} value={form.notes} onChange={set('notes')} />
      </label>
      {error ? <div className="error">{error}</div> : null}
      <div className="form-actions">
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
        {onCancel ? <button type="button" onClick={onCancel}>Cancel</button> : null}
      </div>
    </form>
  );
}
