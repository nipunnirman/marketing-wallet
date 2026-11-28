'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ProjectForm from '@/components/ProjectForm';
import StatCard from '@/components/StatCard';
import { money } from '@/lib/format';
import { sumSummaries } from '@/lib/summary';

export default function Dashboard() {
  const router = useRouter();
  const [projects, setProjects] = useState(null);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState('all');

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

  const list = (projects || []).filter((p) => filter === 'all' || p.status === filter);
  const total = sumSummaries((projects || []).map((p) => p.summary));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Wallet overview</h1>
          <div className="muted">All projects — money received from clients, costs and profit.</div>
        </div>
        <button className="btn-primary" onClick={() => setShowForm((v) => !v)}>
          {showForm ? 'Close' : '+ New project'}
        </button>
      </div>

      {showForm ? (
        <div style={{ marginBottom: 20 }}>
          <ProjectForm submitLabel="Create project" onSubmit={createProject} onCancel={() => setShowForm(false)} />
        </div>
      ) : null}

      {error ? <div className="error">{error}</div> : null}

      <div className="stats">
        <StatCard label="Received from clients" value={money(total.received)} sub={`Maintenance: ${money(total.maintenanceReceived)}`} />
        <StatCard label="Total costs" value={money(total.costs)} sub={`Boosting ${money(total.boosting)} · Expenses ${money(total.expenses)}`} />
        <StatCard label="Profit" value={money(total.profit)} tone={total.profit >= 0 ? 'good' : 'bad'} />
        <StatCard label="Clients still owe" value={money(total.outstanding)} tone={total.outstanding > 0 ? 'warn' : ''} sub={total.unallocated > 0 ? `${money(total.unallocated)} received but not split` : undefined} />
        <StatCard label="Unpaid to editors" value={money(total.editorUnpaid)} tone={total.editorUnpaid > 0 ? 'warn' : ''} />
      </div>

      <div className="section">
        <div className="page-head" style={{ marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>Projects</h2>
          <div className="row">
            {['all', 'active', 'paused', 'completed'].map((s) => (
              <button key={s} className={filter === s ? 'btn-primary' : ''} onClick={() => setFilter(s)}>{s}</button>
            ))}
          </div>
        </div>

        {projects === null && !error ? <div className="muted">Loading…</div> : null}
        {projects && list.length === 0 ? (
          <div className="card empty">No projects yet. Click “New project” to add your first client.</div>
        ) : null}

        <div className="projects">
          {list.map((p) => (
            <Link key={p._id} href={`/projects/${p._id}`} className="card project-card">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h3>{p.name}</h3>
                <span className={`badge ${p.status}`}>{p.status}</span>
              </div>
              <div className="muted small">
                {p.client || 'No client name'} · {p.counts.posts} posts · {p.counts.videos} videos
              </div>
              <div className="kv">
                <span className="muted">Received</span><span>{money(p.summary.received)}</span>
                <span className="muted">Costs</span><span>{money(p.summary.costs)}</span>
                <span className="muted">Profit</span>
                <span className={p.summary.profit >= 0 ? 'pos' : 'neg'}>{money(p.summary.profit)}</span>
                {p.summary.advance > 0 ? (
                  <><span className="muted">Paid extra</span><span className="pos">{money(p.summary.advance)}</span></>
                ) : (
                  <><span className="muted">Client owes</span><span className={p.summary.outstanding > 0 ? 'neg' : ''}>{money(p.summary.outstanding)}</span></>
                )}
                {p.summary.thisMonth ? (
                  <><span className="muted">This month</span>
                  <span>{money(p.summary.thisMonth.paid.total)} / {money(p.summary.thisMonth.due.total)}</span></>
                ) : null}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
