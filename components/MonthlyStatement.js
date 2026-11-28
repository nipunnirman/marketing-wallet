'use client';

import { BILL_TYPES, monthLabel } from '@/lib/billing';
import { money } from '@/lib/format';

const STATUS = { paid: 'Paid', partial: 'Part paid', unpaid: 'Not paid', advance: 'Paid extra' };

function PaidOfDue({ paid, due }) {
  if (!due && !paid) return <span className="muted">—</span>;
  const done = paid + 0.005 >= due;
  return (
    <span className="paid-of-due">
      <span className={done ? 'pos' : ''}>{money(paid)}</span>
      <span className="muted small">of {money(due)}</span>
    </span>
  );
}

function Balance({ value }) {
  if (value > 0.005) return <b className="neg">{money(value)}</b>;
  if (value < -0.005) return <b className="pos">+{money(-value)}</b>;
  return <b className="pos">{money(0)}</b>;
}

export default function MonthlyStatement({ rows, onPay }) {
  const visible = rows.filter((r) => r.status !== 'empty');
  const total = visible.reduce(
    (t, r) => ({ due: t.due + r.due.total, paid: t.paid + r.paid.total }),
    { due: 0, paid: 0 }
  );

  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
        <h2 style={{ margin: 0 }}>Monthly statement</h2>
      </div>
      <p className="muted small" style={{ marginTop: 0 }}>
        Each month: maintaining fee + posts + videos + boosting the client should pay, and how much of it they've paid.
        Set the monthly fee and start date with “Edit project”.
      </p>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Month</th>
              {BILL_TYPES.map((t) => <th key={t} className="num">{t}</th>)}
              <th className="num">Total due</th>
              <th className="num">Paid</th>
              <th className="num">Balance</th>
              <th>Status</th>
              <th className="actions"></th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr><td colSpan={BILL_TYPES.length + 6} className="empty">Nothing to bill yet. Add posts, videos or a monthly fee.</td></tr>
            ) : (
              visible.map((r) => {
                const extra = r.paid.Other + r.paid.Unallocated;
                return (
                  <tr key={r.month}>
                    <td data-label="Month" className="primary-cell">
                      {monthLabel(r.month)}
                      <span className={`badge ${r.status} only-mobile`}>{STATUS[r.status]}</span>
                    </td>
                    {BILL_TYPES.map((t) => (
                      <td key={t} data-label={t} className="num"><PaidOfDue paid={r.paid[t]} due={r.due[t]} /></td>
                    ))}
                    <td data-label="Total due" className="num">{money(r.due.total)}</td>
                    <td data-label="Paid" className="num">
                      <span className="paid-of-due">
                        <span>{money(r.paid.total)}</span>
                        {extra > 0 ? (
                          <span className="muted small">
                            {r.paid.Unallocated > 0 ? `${money(r.paid.Unallocated)} not split` : `${money(r.paid.Other)} other`}
                          </span>
                        ) : null}
                      </span>
                    </td>
                    <td data-label="Balance" className="num"><Balance value={r.balance} /></td>
                    <td data-label="Status" className="hide-mobile"><span className={`badge ${r.status}`}>{STATUS[r.status]}</span></td>
                    <td className="actions">
                      {r.balance > 0.005 ? (
                        <button type="button" className="btn-link" onClick={() => onPay(r.month)}>Record payment</button>
                      ) : null}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {visible.length > 0 ? (
            <tfoot>
              <tr>
                <td className="total-title">All months</td>
                {BILL_TYPES.map((t) => <td key={t} className="blank"></td>)}
                <td data-label="Total due" className="num">{money(total.due)}</td>
                <td data-label="Paid" className="num">{money(total.paid)}</td>
                <td data-label="Balance" className="num"><Balance value={total.due - total.paid} /></td>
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
