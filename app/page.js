'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ProjectForm from '@/components/ProjectForm';
import StatCard from '@/components/StatCard';
import { money, monthLabel } from '@/lib/format';
import { sumSummaries } from '@/lib/summary';

export default function Dashboard() {
  const router = useRouter();
  const [projects, setProjects] = useState(null);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [month, setMonth] = useState('all');

  useEffect(() => {
    fetch('/api/projects')
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Could not load projects');
        setProjects(d);
      })
      .catch((e) => setError(e.message));
  }, []);

  async function createProject(form) {
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not create project');
    router.push(`/projects/${data._id}`);
  }

  const all = projects || [];
  const months = [...new Set(all.map((p) => p.month))].sort().reverse();
  const names = [...new Set(all.map((p) => p.name))].sort();
  const shownMonths = month === 'all' ? months : months.filter((m) => m === month);
  const total = sumSummaries(all.filter((p) => month === 'all' || p.month === month).map((p) => p.summary));

  return (
    <>
      <div className="page-head">
        <h1>Wallet</h1>
        <button className="btn-primary" onClick={() => setShowForm((v) => !v)}>
          {showForm ? 'Close' : '+ New project'}
        </button>
      </div>

      {showForm ? (
        <div style={{ marginBottom: 20 }}>
          <ProjectForm names={names} submitLabel="Create project" onSubmit={createProject} onCancel={() => setShowForm(false)} />
        </div>
      ) : null}

      {error ? <div className="error">{error}</div> : null}
      {projects === null && !error ? <div className="muted">Loading…</div> : null}

      {projects ? (
        <>
          {months.length > 1 ? (
            <div className="row" style={{ marginBottom: 12 }}>
              {['all', ...months].map((m) => (
                <button key={m} className={month === m ? 'btn-primary' : ''} onClick={() => setMonth(m)}>
                  {m === 'all' ? 'All months' : monthLabel(m)}
                </button>
              ))}
            </div>
          ) : null}

          <div className="total-card">
            <div className="total-label">Total income, {month === 'all' ? 'all projects' : monthLabel(month)}</div>
            <div className="total-value">{money(total.management)}</div>
            <div className="total-label">Management cost only</div>
          </div>

          <div className="stats">
            <StatCard label="Payments received" value={money(total.payment)} />
            <StatCard label="Ad cost" value={money(total.adCost)} />
            <StatCard label="Post creating cost" value={money(total.postCost)} />
            <StatCard label="Clients still owe" value={money(total.owes)} tone={total.owes > 0 ? 'warn' : ''} />
          </div>

          {all.length === 0 ? (
            <div className="card empty section">No projects yet. Add your first one with “New project”.</div>
          ) : null}

          {shownMonths.map((m) => {
            const list = all.filter((p) => p.month === m);
            return (
              <section key={m}>
                <div className="month-head">
                  <h2>{monthLabel(m)}</h2>
                  <span><span className="muted">Income </span><b>{money(sumSummaries(list.map((p) => p.summary)).management)}</b></span>
                </div>
                <div className="projects">
                  {list.map((p) => (
                    <Link key={p._id} href={`/projects/${p._id}`} className="card project-card">
                      <h3>{p.name}</h3>
                      <div className="kv">
                        <span className="muted">Management cost</span><span>{money(p.summary.management)}</span>
                        <span className="muted">Ad cost</span><span>{money(p.summary.adCost)}</span>
                        <span className="muted">Post creating cost</span><span>{money(p.summary.postCost)}</span>
                        <span className="muted">Payment</span><span>{money(p.summary.payment)}</span>
                        {p.summary.extra > 0 ? (
                          <><span className="muted">Paid extra</span><span className="pos">{money(p.summary.extra)}</span></>
                        ) : (
                          <><span className="muted">Client owes</span><span className={p.summary.owes > 0 ? 'neg' : ''}>{money(p.summary.owes)}</span></>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </>
      ) : null}
    </>
  );
}
