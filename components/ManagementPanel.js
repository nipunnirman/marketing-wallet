'use client';

import { useState } from 'react';

// The one amount we decide ourselves. It is our income and goes up to the total.
export default function ManagementPanel({ value, onSave }) {
  const [amount, setAmount] = useState(value || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const changed = Number(amount || 0) !== Number(value || 0);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSave({ managementCost: amount });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h2>Management cost</h2>
      <form onSubmit={submit} className="card">
        <div className="form-grid">
          <label className="field">Amount you charge for this month
            <input type="number" min="0" step="any" value={amount} placeholder="0" onChange={(e) => setAmount(e.target.value)} />
          </label>
          <div>
            <button type="submit" className="btn-primary" disabled={busy || !changed}>{busy ? 'Saving…' : changed ? 'Save' : 'Saved'}</button>
          </div>
        </div>
        <div className="muted small" style={{ marginTop: 10 }}>This is your income. It is added to the total on the home page.</div>
        {error ? <div className="error">{error}</div> : null}
      </form>
    </div>
  );
}
