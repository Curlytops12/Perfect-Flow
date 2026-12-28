import React, { useState, useEffect, useCallback } from 'react';
import { ChartColumn, ArrowLeft } from 'lucide-react';
import { supabase } from '../utils/supabaseClient';
import Dashboard from './Dashboard';
import { celebrate } from '../utils/celebrate';
import { roleColor, roleName } from '../utils/roleColor';

// Private task page. The tasks are made on the owner's Mac and synced here;
// row level security (migration 8) is what keeps them private.
const due = (t) => { const d = Date.parse(t.due?.length === 10 ? `${t.due}T23:59:59+08:00` : t.due); return Number.isNaN(d) ? Infinity : d; };
const day = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });
const soon = (t) => due(t) - Date.now() < 864e5;
const rank = (a, b) => (soon(a) ? 0 : a.priority) - (soon(b) ? 0 : b.priority) || due(a) - due(b) || a.created - b.created;
const fmt = (t, timeZone) => new Date(due(t)).toLocaleString('en-US', { timeZone, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export { due };

export default function Brain() {
  const [tasks, setTasks] = useState([]);
  const [pending, setPending] = useState(0);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [dash, setDash] = useState(false);
  const [picking, setPicking] = useState(null); // { id, date } while choosing a day

  const load = useCallback(async () => {
    const [t, c] = await Promise.all([
      // Open items, plus what was finished recently for the dashboard.
      supabase.from('brain_tasks').select('*')
        .or(`state.in.(inbox,open),and(state.eq.done,done_at.gte.${Math.floor(Date.now() / 1000) - 8 * 86400})`),
      supabase.from('brain_captures').select('id', { count: 'exact', head: true }),
    ]);
    if (t.error || c.error) { setError((t.error || c.error).message); return; }
    setError('');
    setTasks(t.data);
    setPending(c.count || 0);
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, [load]);

  const change = async (task, updates) => {
    const now = Date.now() / 1000;
    const { error: e } = await supabase.from('brain_tasks')
      .update({ ...updates, updated: now, done_at: updates.state === 'done' ? now : null })
      .eq('id', task.id);
    if (e) { setError(e.message); return; }
    if (updates.state === 'done') celebrate();
    load();
  };

  const schedule = (task, date) => { setPicking(null); change(task, { priority: task.priority === 1 ? 2 : task.priority, due: date || null }); };
  const ask = (task) => setPicking({ id: task.id, date: task.due?.slice(0, 10) || '' });

  const capture = async () => {
    if (!text.trim()) return;
    const { error: e } = await supabase.from('brain_captures').insert({ text: text.trim() });
    if (e) { setError(e.message); return; }
    setText('');
    load();
  };

  const pick = (state, kind) => tasks.filter((t) => t.state === state && (!kind || t.kind === kind)).sort(rank);
  const open = pick('open', 'task');
  const done = [['Done', { state: 'done' }], ['✕', { state: 'dropped' }]];
  const groups = [
    ['Do these now', open.slice(0, 3), done],
    ['Inbox: keep or drop', pick('inbox'), [['Keep', { state: 'open' }], ['Urgent', { state: 'open', priority: 1 }], ['✕', { state: 'dropped' }]]],
    ['Other tasks', open.slice(3), done],
    ['Waiting on others', pick('open', 'waiting'), done],
    ['Ideas parking lot', pick('open', 'idea'), [['✕', { state: 'dropped' }]]],
  ];

  return (
    <div className="brain">
      <button className="dash-fab" onClick={() => setDash(!dash)} title={dash ? 'Back to tasks' : 'Dashboard'}>
        {dash ? <ArrowLeft size={18} /> : <ChartColumn size={18} />}
      </button>
      <div className="brain-face" key={dash ? 'dash' : 'tasks'}>
      {dash ? <Dashboard tasks={tasks} /> : (
      <>
      <textarea className="brain-input" rows="3" value={text} onChange={(e) => setText(e.target.value)}
        placeholder="Type or dictate a task. Your Mac will sort it." />
      <button className="brain-btn brain-add" onClick={capture}>Add</button>
      {pending > 0 && <p className="section-hint">{pending} waiting for your Mac to sort.</p>}
      {error && <p className="section-hint brain-hot">{error}</p>}

      {groups.map(([name, list, actions], i) => (i > 0 && !showAll ? null : (
        <React.Fragment key={name}>
        <section className={i === 0 ? 'brain-now' : ''}>
          <h3 className="brain-head">{name}</h3>
          {list.length === 0 && <p className="section-hint">Nothing here.</p>}
          {list.map((t) => (
            <div className="brain-card" key={t.id} style={{ '--role': roleColor(t.role) }}>
              <div>{t.priority === 1 && <span className="brain-urgent">Urgent</span>}{t.title}</div>
              <div className="section-hint">{roleName(t.role)} · P{t.priority} · {t.source}</div>
              {due(t) !== Infinity && (
                <div className={`section-hint ${soon(t) ? 'brain-hot' : ''}`}>
                  {t.due.length === 10 ? `Scheduled ${day(t.due)}` : `Due ${fmt(t, 'Asia/Manila')} Manila (${fmt(t, 'America/Chicago')} Central)`}
                </div>
              )}
              {due(t) === Infinity && t.state === 'open' && t.kind === 'task' && t.priority !== 1 && <div className="section-hint">When: TBD</div>}
              {picking?.id === t.id ? (
                <div className="brain-actions">
                  <input type="date" className="brain-date" aria-label="Scheduled date" value={picking.date} onChange={(e) => setPicking({ id: t.id, date: e.target.value })} />
                  <button className="brain-btn" onClick={() => schedule(t, picking.date)}>Save</button>
                  <button className="brain-btn" onClick={() => schedule(t, '')}>TBD</button>
                  <button className="brain-btn" onClick={() => setPicking(null)}>Cancel</button>
                </div>
              ) : (
              <div className="brain-actions">
                {(t.state === 'open' && t.kind !== 'idea'
                  ? [actions[0], ...(t.priority === 1 ? [['Not urgent', null]] : [['Urgent', { priority: 1 }], ['Schedule', null]]), ...actions.slice(1)]
                  : actions).map(([label, updates]) => (
                  <button className="brain-btn" key={label} onClick={() => (updates ? change(t, updates) : ask(t))}>{label}</button>
                ))}
              </div>
              )}
            </div>
          ))}
        </section>
        {i === 0 && (
          <button className="brain-btn brain-toggle" onClick={() => setShowAll(!showAll)}>
            {showAll ? 'Hide other tasks' : `Show other tasks${pick('inbox').length ? ` (${pick('inbox').length} new)` : ''}`}
          </button>
        )}
        </React.Fragment>
      )))}
      </>
      )}
      </div>
    </div>
  );
}
