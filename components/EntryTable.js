'use client';

import { useState } from 'react';
import { money, fmtDate, toInputDate } from '@/lib/format';

const today = () => new Date().toISOString().slice(0, 10);

function emptyDraft(fields) {
  const d = {};
  for (const f of fields) {
    if (f.type === 'bool') d[f.key] = false;
    else if (f.type === 'date') d[f.key] = today();
    else if (f.type === 'select') d[f.key] = f.options[0];
    else d[f.key] = '';
  }
  return d;
}

function toDraft(fields, row) {
  const d = {};
  for (const f of fields) {
    if (f.type === 'bool') d[f.key] = !!row[f.key];
    else if (f.type === 'date') d[f.key] = toInputDate(row[f.key]);
    else d[f.key] = row[f.key] ?? '';
  }
  return d;
}

function FieldInput({ field, value, onChange }) {
  if (field.type === 'bool') {
    return <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />;
  }
  if (field.type === 'select') {
    return (
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {field.options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    );
  }
  return (
    <input
      type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
      min={field.type === 'number' ? '0' : undefined}
      step={field.type === 'number' ? 'any' : undefined}
      value={value}
      placeholder={field.type === 'number' ? '0' : ''}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export default function EntryTable({ projectId, section, config, rows, onChange }) {
  const { fields } = config;
  const [draft, setDraft] = useState(() => emptyDraft(fields));
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const base = `/api/projects/${projectId}/${section}`;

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

  async function add(e) {
    e.preventDefault();
    if (await call(base, 'POST', draft)) setDraft(emptyDraft(fields));
  }

  function startEdit(row) {
    setEditingId(row._id);
    setEditDraft(toDraft(fields, row));
  }

  async function saveEdit() {
    if (await call(`${base}/${editingId}`, 'PATCH', editDraft)) setEditingId(null);
  }

  async function remove(row) {
    if (!confirm(`Delete this ${config.singular}?`)) return;
    await call(`${base}/${row._id}`, 'DELETE');
  }

  function toggle(row, key) {
    call(`${base}/${row._id}`, 'PATCH', { [key]: !row[key] });
  }

  function display(field, row) {
    const v = row[field.key];
    if (field.type === 'bool') {
      return (
        <button type="button" className={`badge ${v ? 'yes' : 'no'}`} onClick={() => toggle(row, field.key)} disabled={busy} title="Click to change">
          {v ? 'Yes' : 'No'}
        </button>
      );
    }
    if (field.type === 'number') return money(v);
    if (field.type === 'date') return fmtDate(v);
    return v || <span className="muted">—</span>;
  }

  const sorted = [...rows].sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));
  const totalFor = (key) => rows.reduce((t, r) => t + (Number(r[key]) || 0), 0);
  const firstTotalIdx = fields.findIndex((f) => f.total);

  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>{config.label}</h2>
        <button type="button" className={showAdd ? '' : 'btn-primary'} onClick={() => setShowAdd((v) => !v)}>
          {showAdd ? 'Close' : `+ Add ${config.singular}`}
        </button>
      </div>

      {showAdd ? (
      <form onSubmit={add} className="card" style={{ marginBottom: 14 }}>
        <div className="form-grid">
          {fields.map((f) => (
            <label key={f.key} className={`field ${f.type === 'bool' ? 'check' : ''} ${f.type === 'text' ? 'full' : ''}`}>
              {f.type === 'bool' ? (
                <>
                  <FieldInput field={f} value={draft[f.key]} onChange={(v) => setDraft({ ...draft, [f.key]: v })} />
                  {f.label}
                </>
              ) : (
                <>
                  {f.label}{f.required ? ' *' : ''}
                  <FieldInput field={f} value={draft[f.key]} onChange={(v) => setDraft({ ...draft, [f.key]: v })} />
                </>
              )}
            </label>
          ))}
          <div className="full-mobile">
            <button type="submit" className="btn-primary btn-block" disabled={busy}>{busy ? 'Saving…' : 'Add'}</button>
          </div>
        </div>
      </form>
      ) : null}

      {error ? <div className="error">{error}</div> : null}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {fields.map((f) => (
                <th key={f.key} className={f.type === 'number' ? 'num' : ''}>{f.label}</th>
              ))}
              <th className="actions"></th>
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 ? (
              <tr><td colSpan={fields.length + 1} className="empty">No {config.label.toLowerCase()} yet.</td></tr>
            ) : (
              sorted.map((row) =>
                editingId === row._id ? (
                  <tr key={row._id}>
                    {fields.map((f) => (
                      <td key={f.key} data-label={f.label}>
                        <FieldInput field={f} value={editDraft[f.key]} onChange={(v) => setEditDraft({ ...editDraft, [f.key]: v })} />
                      </td>
                    ))}
                    <td className="actions">
                      <button type="button" className="btn-primary" onClick={saveEdit} disabled={busy}>Save</button>{' '}
                      <button type="button" onClick={() => setEditingId(null)}>Cancel</button>
                    </td>
                  </tr>
                ) : (
                  <tr key={row._id}>
                    {fields.map((f) => (
                      <td key={f.key} data-label={f.label} className={`${f.type === 'number' ? 'num' : ''} ${f.key === fields[0].key ? 'primary-cell' : ''}`}>{display(f, row)}</td>
                    ))}
                    <td className="actions">
                      <button type="button" className="btn-link" onClick={() => startEdit(row)}>Edit</button>
                      <button type="button" className="btn-link danger" onClick={() => remove(row)} disabled={busy}>Delete</button>
                    </td>
                  </tr>
                )
              )
            )}
          </tbody>
          {rows.length > 0 && firstTotalIdx >= 0 ? (
            <tfoot>
              <tr>
                {fields.map((f, i) => (
                  <td key={f.key} data-label={f.total ? f.label : ''} className={`${f.type === 'number' ? 'num' : ''} ${!f.total && i !== 0 ? 'blank' : ''} ${i === 0 ? 'total-title' : ''}`}>
                    {f.total ? money(totalFor(f.key)) : i === 0 ? 'Total' : ''}
                  </td>
                ))}
                <td className="blank"></td>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </div>
  );
}
