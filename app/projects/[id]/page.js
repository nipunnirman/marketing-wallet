'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import EntryTable from '@/components/EntryTable';
import ManagementPanel from '@/components/ManagementPanel';
import ProjectForm from '@/components/ProjectForm';
import { SECTIONS } from '@/lib/sections';
import { summarize } from '@/lib/summary';
import { money, monthLabel } from '@/lib/format';

export default function ProjectPage() {
  const { id } = useParams();
  const router = useRouter();
  const [project, setProject] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('payments');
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
    if (!confirm(`Delete “${project.name}” for ${monthLabel(project.month)} and all its records? This cannot be undone.`)) return;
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
  const branches = [
    { key: 'payments', label: 'Payment', value: s.payment, sub: 'From the client' },
    { key: 'adCosts', label: 'Ad cost', value: s.adCost, sub: 'Boosting only' },
    { key: 'postCosts', label: 'Post creating cost', value: s.postCost, sub: 'Posts and videos' },
    { key: 'management', label: 'Management cost', value: s.management, sub: 'Your income, goes to total', income: true },
  ];

  return (
    <>
      <div style={{ marginBottom: 10 }}><Link href="/">← All projects</Link></div>

      <div className="page-head">
        <div>
          <h1>{project.name} / {monthLabel(project.month)}</h1>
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

      <div className="branches">
        {branches.map((b) => (
          <button
            key={b.key}
            type="button"
            aria-pressed={tab === b.key}
            className={`branch ${b.income ? 'income' : ''} ${tab === b.key ? 'active' : ''}`}
            onClick={() => setTab(b.key)}
          >
            <span className="branch-label">{b.label}</span>
            <span className="branch-value">{money(b.value)}</span>
            <span className="branch-sub">{b.sub}</span>
          </button>
        ))}
      </div>

      <div className="card bill">
        <span>
          <span className="muted">Client should pay </span><b>{money(s.bill)}</b>
          <span className="muted small"> (management + ad + post creating)</span>
        </span>
        {s.extra > 0 ? (
          <span><span className="muted">Paid extra </span><b className="pos">{money(s.extra)}</b></span>
        ) : (
          <span><span className="muted">Still owes </span><b className={s.owes > 0 ? 'neg' : 'pos'}>{money(s.owes)}</b></span>
        )}
      </div>

      {tab === 'management' ? (
        <ManagementPanel key={project.managementCost} value={project.managementCost} onSave={saveProject} />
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
    </>
  );
}
