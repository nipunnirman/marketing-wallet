'use client';

import { useState } from 'react';
import { PROJECT_STATUSES } from '@/lib/sections';
import { toInputDate } from '@/lib/format';

export default function ProjectForm({ initial = {}, submitLabel = 'Save', onSubmit, onCancel }) {
  const [form, setForm] = useState({
    name: initial.name || '',
    client: initial.client || '',
    contact: initial.contact || '',
    monthlyFee: initial.monthlyFee ?? '',
    startDate: toInputDate(initial.startDate),
    status: initial.status || 'active',
    notes: initial.notes || '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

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
        <label className="field">Project name *
          <input value={form.name} onChange={set('name')} required placeholder="e.g. ABC Bakery – Social Media" />
        </label>
        <label className="field">Client
          <input value={form.client} onChange={set('client')} placeholder="Client name" />
        </label>
        <label className="field">Contact
          <input value={form.contact} onChange={set('contact')} placeholder="Phone / email" />
        </label>
        <label className="field">Monthly maintaining fee
          <input type="number" min="0" step="any" value={form.monthlyFee} onChange={set('monthlyFee')} placeholder="0" />
        </label>
        <label className="field">Start date
          <input type="date" value={form.startDate} onChange={set('startDate')} />
        </label>
        <label className="field">Status
          <select value={form.status} onChange={set('status')}>
            {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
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
