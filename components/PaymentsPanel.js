'use client';

import { useEffect, useMemo, useState } from 'react';
import { ALLOC_TYPES, BILL_TYPES, autoSplit, buildStatement, monthKey, monthLabel, paymentMonth, paymentSplit } from '@/lib/billing';
import { money, fmtDate, toInputDate } from '@/lib/format';

const today = () => new Date().toISOString().slice(0, 10);
const num = (v) => Number(v) || 0;

function newDraft(month) {
  return { date: today(), month: month || monthKey(), amount: '', note: '', allocations: [] };
}

export default function PaymentsPanel({ project, onChange, payMonth, onPayMonthHandled }) {
  const [form, setForm] = useState(null); // null | { id?: string }
  const [draft, setDraft] = useState(newDraft());
  const [manual, setManual] = useState(false); // user changed the split by hand
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const base = `/api/projects/${project._id}/payments`;

  // What is still due for a month, not counting the payment being edited
  const rowFor = (month, excludeId) =>
    buildStatement(project, { excludePaymentId: excludeId }).find((r) => r.month === month) || null;

  const monthRow = useMemo(
    () => (form ? rowFor(draft.month, form.id) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [project, form, draft.month]
  );

  function openAdd(month) {
    setForm({});
    setManual(false);
    setError('');
    setDraft(newDraft(month));
  }

  // "Record payment" from the monthly statement
  useEffect(() => {
    if (payMonth) {
      openAdd(payMonth);
      onPayMonthHandled?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payMonth]);

  function openEdit(p) {
    setForm({ id: p._id });
    setManual(true);
    setError('');
    setDraft({
      date: toInputDate(p.date),
      month: paymentMonth(p),
      amount: p.amount ?? '',
      note: p.note || '',
      allocations: paymentSplit(p)
        .filter((a) => a.type !== 'Unallocated')
        .map((a) => ({ ...a })),
    });
  }

  // Change amount / month: keep the automatic split up to date unless edited by hand
  function update(patch) {
    const next = { ...draft, ...patch };
    if (!manual && ('amount' in patch || 'month' in patch)) {
      next.allocations = num(next.amount) > 0 ? autoSplit(next.amount, rowFor(next.month, form?.id)) : [];
    }
    setDraft(next);
  }

  function setAlloc(i, patch) {
    setManual(true);
    setDraft({ ...draft, allocations: draft.allocations.map((a, j) => (j === i ? { ...a, ...patch } : a)) });
  }
  function addAlloc() {
    setManual(true);
    const used = new Set(draft.allocations.map((a) => a.type));
    const type = ALLOC_TYPES.find((t) => !used.has(t)) || 'Other';
    setDraft({ ...draft, allocations: [...draft.allocations, { type, amount: '' }] });
  }
  function removeAlloc(i) {
    setManual(true);
    setDraft({ ...draft, allocations: draft.allocations.filter((_, j) => j !== i) });
  }
  function runAutoSplit() {
    setManual(false);
    setDraft({ ...draft, allocations: autoSplit(draft.amount, monthRow) });
  }

  const splitTotal = draft.allocations.reduce((t, a) => t + num(a.amount), 0);
  const notSplit = num(draft.amount) - splitTotal;

  async function call(url, method, body) {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      onChange(data);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function save(e) {
    e.preventDefault();
    if (notSplit < -0.005) return setError('The split is more than the payment amount.');
    const body = { ...draft, allocations: draft.allocations.filter((a) => num(a.amount) > 0) };
    const ok = form.id ? await call(`${base}/${form.id}`, 'PATCH', body) : await call(base, 'POST', body);
    if (ok) setForm(null);
  }

  async function remove(p) {
    if (!confirm(`Delete this payment of ${money(p.amount)}?`)) return;
    await call(`${base}/${p._id}`, 'DELETE');
  }

  const payments = [...(project.payments || [])].sort(
    (a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt)
  );
  const total = payments.reduce((t, p) => t + num(p.amount), 0);

  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>Client payments</h2>
        {form ? (
          <button type="button" onClick={() => setForm(null)}>Close</button>
        ) : (
          <button type="button" className="btn-primary" onClick={() => openAdd()}>+ Add payment</button>
        )}
      </div>

      {form ? (
        <form onSubmit={save} className="card" style={{ marginBottom: 14 }}>
          <h2>{form.id ? 'Edit payment' : 'New payment'}</h2>
          <div className="form-grid">
            <label className="field">Amount received *
              <input type="number" min="0" step="any" required value={draft.amount} placeholder="e.g. 50000"
                onChange={(e) => update({ amount: e.target.value })} autoFocus />
            </label>
            <label className="field">For month
              <input type="month" required value={draft.month} onChange={(e) => update({ month: e.target.value })} />
            </label>
            <label className="field">Date received
              <input type="date" value={draft.date} onChange={(e) => update({ date: e.target.value })} />
            </label>
            <label className="field full">Note
              <input value={draft.note} placeholder="e.g. Bank transfer, 1st half" onChange={(e) => update({ note: e.target.value })} />
            </label>
          </div>

          {monthRow ? (
            <div className="due-box">
              <div className="due-title">Still due for {monthLabel(draft.month)}</div>
              <div className="due-grid">
                {BILL_TYPES.map((t) => {
                  const left = Math.max(0, monthRow.due[t] - monthRow.paid[t]);
                  return (
                    <div key={t}>
                      <span className="muted small">{t}</span>
                      <b className={left > 0 ? '' : 'pos'}>{money(left)}</b>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="due-box muted small">Nothing billed for {monthLabel(draft.month)} yet.</div>
          )}

          <div className="split-head">
            <b>Split this payment</b>
            <div className="row">
              <button type="button" onClick={runAutoSplit} disabled={!num(draft.amount)}>Auto split</button>
              <button type="button" onClick={addAlloc}>+ Line</button>
            </div>
          </div>

          {draft.allocations.length === 0 ? (
            <div className="muted small" style={{ margin: '6px 0' }}>Type an amount and it is split automatically, or add lines yourself.</div>
          ) : (
            <div className="alloc-list">
              {draft.allocations.map((a, i) => (
                <div key={i} className="alloc-row">
                  <select value={a.type} onChange={(e) => setAlloc(i, { type: e.target.value })}>
                    {ALLOC_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <input type="number" min="0" step="any" value={a.amount} placeholder="0"
                    onChange={(e) => setAlloc(i, { amount: e.target.value })} />
                  <button type="button" className="btn-link danger" onClick={() => removeAlloc(i)} aria-label="Remove line">✕</button>
                </div>
              ))}
            </div>
          )}

          <div className={`split-status ${notSplit < -0.005 ? 'over' : notSplit > 0.005 ? 'left' : 'ok'}`}>
            Split {money(splitTotal)} of {money(draft.amount)}
            {notSplit > 0.005 ? ` · ${money(notSplit)} not split yet` : ''}
            {notSplit < -0.005 ? ` · over by ${money(-notSplit)}` : ''}
          </div>

          {error ? <div className="error">{error}</div> : null}
          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={busy || notSplit < -0.005}>
              {busy ? 'Saving…' : form.id ? 'Save payment' : 'Add payment'}
            </button>
            <button type="button" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      ) : null}

      {!form && error ? <div className="error">{error}</div> : null}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date received</th>
              <th>For month</th>
              <th className="num">Amount</th>
              <th>Split</th>
              <th>Note</th>
              <th className="actions"></th>
            </tr>
          </thead>
          <tbody>
            {payments.length === 0 ? (
              <tr><td colSpan={6} className="empty">No payments yet.</td></tr>
            ) : (
              payments.map((p) => (
                <tr key={p._id}>
                  <td data-label="Date" className="primary-cell">{fmtDate(p.date || p.createdAt)}</td>
                  <td data-label="For month">{monthLabel(paymentMonth(p))}</td>
                  <td data-label="Amount" className="num"><b>{money(p.amount)}</b></td>
                  <td data-label="Split">
                    <div className="chips">
                      {paymentSplit(p).map((a, i) => (
                        <span key={i} className={`chip ${a.type === 'Unallocated' ? 'warn' : ''}`}>
                          {a.type === 'Unallocated' ? 'Not split' : a.type} {money(a.amount)}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td data-label="Note">{p.note || <span className="muted">—</span>}</td>
                  <td className="actions">
                    <button type="button" className="btn-link" onClick={() => openEdit(p)}>Edit</button>
                    <button type="button" className="btn-link danger" onClick={() => remove(p)} disabled={busy}>Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {payments.length > 0 ? (
            <tfoot>
              <tr>
                <td className="total-title">Total received</td>
                <td className="blank"></td>
                <td data-label="Amount" className="num">{money(total)}</td>
                <td className="blank"></td>
                <td className="blank"></td>
                <td className="blank"></td>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </div>
  );
}
