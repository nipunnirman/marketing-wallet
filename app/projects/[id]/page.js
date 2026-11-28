'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import EntryTable from '@/components/EntryTable';
import MonthlyStatement from '@/components/MonthlyStatement';
import PaymentsPanel from '@/components/PaymentsPanel';
import ProjectForm from '@/components/ProjectForm';
import StatCard from '@/components/StatCard';
import { SECTIONS } from '@/lib/sections';
import { summarize } from '@/lib/summary';
import { buildStatement, monthLabel } from '@/lib/billing';
import { money, fmtDate } from '@/lib/format';

const TABS = ['monthly', 'posts', 'videos', 'expenses', 'payments'];
const TAB_LABELS = { monthly: 'Monthly' };

export default function ProjectPage() {
  const { id } = useParams();
  const router = useRouter();
  const [project, setProject] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('monthly');
  const [payMonth, setPayMonth] = useState(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    fetch(`/api/projects/${id}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Could not load project');
        setProject(d);
      })
      .catch((e) => setError(e.message));
  }, [id]);

  async function saveProject(form) {
    const res = await fetch(`/api/projects/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not save');
    setProject(data);
    setEditing(false);
  }

  async function deleteProject() {
    if (!confirm(`Delete project “${project.name}” and all its records? This cannot be undone.`)) return;
    const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
    if (res.ok) router.push('/');
    else setError((await res.json()).error || 'Could not delete');
  }

  if (error) {
    return (
      <>
        <Link href="/">← All projects</Link>
        <div className="error">{error}</div>
      </>
    );
  }
  if (!project) return <div className="muted">Loading…</div>;

  const s = summarize(project);
  const statement = buildStatement(project);
  const tm = s.thisMonth;

  function recordPayment(month) {
    setPayMonth(month);
    setTab('payments');
  }

  return (
    <>
      <div style={{ marginBottom: 10 }}><Link href="/">← All projects</Link></div>

      <div className="page-head">
        <div>
          <div className="row">
            <h1>{project.name}</h1>
            <span className={`badge ${project.status}`}>{project.status}</span>
          </div>
          <div className="muted">
            {project.client || 'No client name'}
            {project.contact ? ` · ${project.contact}` : ''}
            {project.startDate ? ` · since ${fmtDate(project.startDate)}` : ''}
            {project.monthlyFee ? ` · maintaining fee ${money(project.monthlyFee)}/month` : ''}
          </div>
          {project.notes ? <div className="muted small" style={{ marginTop: 4 }}>{project.notes}</div> : null}
        </div>
        <div className="row">
          <button onClick={() => setEditing((v) => !v)}>{editing ? 'Close' : 'Edit project'}</button>
          <button className="btn-danger" onClick={deleteProject}>Delete</button>
        </div>
      </div>

      {editing ? (
        <div style={{ marginBottom: 20 }}>
          <ProjectForm initial={project} onSubmit={saveProject} onCancel={() => setEditing(false)} />
        </div>
      ) : null}

      <div className="group-title">Money in (from client)</div>
      <div className="stats">
        <StatCard
          label="Total to collect"
          value={money(s.billable)}
          sub={`Maintaining ${money(s.maintenanceDue)} · Posts & videos ${money(s.postsPrice + s.videosPrice)} · Boosting ${money(s.boosting)}`}
        />
        <StatCard
          label="Received"
          value={money(s.received)}
          sub={s.unallocated > 0 ? `${money(s.unallocated)} not split yet` : 'All payments split'}
          tone={s.unallocated > 0 ? 'warn' : ''}
        />
        {s.advance > 0 ? (
          <StatCard label="Client paid extra" value={money(s.advance)} tone="good" sub="Advance / credit" />
        ) : (
          <StatCard label="Client still owes" value={money(s.outstanding)} tone={s.outstanding > 0 ? 'bad' : 'good'} />
        )}
        <StatCard
          label={`This month (${monthLabel(tm ? tm.month : null)})`}
          value={tm ? `${money(tm.paid.total)}` : money(0)}
          sub={tm ? `of ${money(tm.due.total)} due${tm.balance > 0.005 ? ` · ${money(tm.balance)} left` : ''}` : 'Nothing due'}
          tone={tm && tm.balance > 0.005 ? 'warn' : 'good'}
        />
      </div>

      <div className="group-title">Money out</div>
      <div className="stats">
        <StatCard label="Editor payments" value={money(s.editorFees)} sub={s.editorUnpaid > 0 ? `${money(s.editorUnpaid)} not paid yet` : 'All paid'} tone={s.editorUnpaid > 0 ? 'warn' : ''} />
        <StatCard label="Boosting cost" value={money(s.boosting)} />
        <StatCard label="Expenses" value={money(s.expenses)} sub={Object.entries(s.expensesByCategory).map(([k, v]) => `${k} ${money(v)}`).join(' · ') || 'Internet, AI tools…'} />
        <StatCard label="Profit" value={money(s.profit)} tone={s.profit >= 0 ? 'good' : 'bad'} sub="Received − all costs" />
      </div>

      <div className="section">
        <div className="tabs">
          {TABS.map((t) => (
            <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
              {TAB_LABELS[t] || SECTIONS[t].short || SECTIONS[t].label}
              {t === 'monthly' ? null : <span className="count">{(project[t] || []).length}</span>}
            </button>
          ))}
        </div>

        {tab === 'monthly' ? (
          <MonthlyStatement rows={statement} onPay={recordPayment} />
        ) : tab === 'payments' ? (
          <PaymentsPanel
            project={project}
            onChange={setProject}
            payMonth={payMonth}
            onPayMonthHandled={() => setPayMonth(null)}
          />
        ) : (
          <EntryTable
            key={tab}
            projectId={id}
            section={tab}
            config={SECTIONS[tab]}
            rows={project[tab] || []}
            onChange={setProject}
          />
        )}
      </div>
    </>
  );
}
