import React, { useState } from 'react';
import { due } from './Brain';
import { roleColor, roleName } from '../utils/roleColor';

// Wins needed for a full day, matching the three "Do these now" slots.
const GOAL = 3;

// A "day" starts at 4pm Manila (wake-up), so one night shift is not split at midnight.
const dayKey = (seconds) => new Date(seconds * 1000 - 8 * 3600e3).toISOString().slice(0, 10);
const weekday = (key) => new Date(`${key}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });

// One line at a time, from many voices, so it stays a surprise.
const CHEERS = {
  start: [
    '🚀 Mission control here. Rocket is fuelled. It just wants one small button press.',
    '☕ Barista says: first task is on the house. Pick the tiny one.',
    '🐢 The turtle also started slow. Very famous turtle now.',
    '🎸 Sound check! One note. That is all. The set can follow.',
    '🦥 Even the sloth moved today. Just saying. Gently.',
    '📻 Good evening Manila! Our first request tonight: any task at all.',
  ],
  going: [
    '🎙️ AND THEY ARE OFF THE MARK! The crowd did not expect this so early!',
    '🌱 Nature documentary voice: here we see the human, finishing things.',
    '🧱 One brick. Walls are just bricks that kept showing up.',
    '🏴‍☠️ Arr, treasure spotted. Keep rowing, captain.',
    '👵 Your lola would tell the neighbours about this one.',
    '🌦️ Forecast: scattered wins, with a strong chance of one more.',
  ],
  almost: [
    '🥁 Drum roll... still rolling... the drummer is begging you. One more!',
    '🍕 That is two slices of three. Who leaves the last slice?',
    '🧗 Your fingers are on the ledge. The view is right there.',
    '🎮 BOSS HEALTH: tiny. Embarrassingly tiny. Finish it.',
    '🎶 You stopped on the V chord. Go on, resolve it.',
    '🐈 A cat would knock the last one off the table. Be the cat.',
  ],
  done: [
    '🎉 Three for three! Please take a bow. A small one, then water.',
    '🏆 The committee has voted. You may now be insufferably pleased.',
    '🕺 Victory lap: one set on the gym equipment, with flair.',
    '🌙 Today is handled. Tomorrow-you says salamat.',
    '🎺 Fanfare! Anything more today is pure showing off.',
    '🧁 You earned the good snack. Not the emergency one. The good one.',
  ],
};

export default function Dashboard({ tasks }) {
  const [pick, setPick] = useState(() => Math.floor(Math.random() * 1000));
  const now = Date.now() / 1000;
  const done = tasks.filter((t) => t.state === 'done' && t.done_at);
  const open = tasks.filter((t) => t.state === 'open' && t.kind === 'task');
  const days = [6, 5, 4, 3, 2, 1, 0].map((ago) => dayKey(now - ago * 86400));
  const perDay = days.map((d) => done.filter((t) => dayKey(t.done_at) === d).length);
  const today = perDay[6];
  const mood = today >= GOAL ? 'done' : today === GOAL - 1 ? 'almost' : today > 0 ? 'going' : 'start';
  const late = open.filter((t) => due(t) < now * 1000).length;
  const urgent = open.filter((t) => t.priority === 1).length;
  const inbox = tasks.filter((t) => t.state === 'inbox').length;
  const roles = [...new Set(open.map((t) => t.role))]
    .map((r) => [r, open.filter((t) => t.role === r).length])
    .sort((a, b) => b[1] - a[1]);

  return (
    <div>
      <button className="dash-cheer" onClick={() => setPick(pick + 1)}>
        {CHEERS[mood][pick % CHEERS[mood].length]}
        <small>Tap for another</small>
      </button>

      <div className="dash-card">
        <div className="dash-big">{today} <span>of {GOAL} wins today</span></div>
        <div className="dash-track"><div className="dash-fill" style={{ width: `${Math.min(today / GOAL, 1) * 100}%` }} /></div>
      </div>

      <div className="dash-tiles">
        <div className="dash-card"><b>{open.length}</b>to do</div>
        <div className="dash-card"><b className={urgent ? 'brain-hot' : ''}>{urgent}</b>urgent</div>
        <div className="dash-card"><b className={late ? 'brain-hot' : ''}>{late}</b>overdue</div>
        <div className="dash-card"><b>{inbox}</b>to sort</div>
      </div>

      <div className="dash-card">
        <h3>Finished, last 7 days</h3>
        <div className="dash-week">
          {days.map((d, i) => (
            <div key={d}>
              <span>{perDay[i] || ''}</span>
              <i style={{ height: `${(perDay[i] / Math.max(...perDay, GOAL)) * 80}px` }} />
              <small>{weekday(d)}</small>
            </div>
          ))}
        </div>
      </div>

      {roles.length > 0 && (
        <div className="dash-card">
          <h3>Where your open tasks are</h3>
          {roles.map(([role, n]) => (
            <div className="dash-role" key={role}>
              <span>{roleName(role)}</span>
              <div className="dash-track"><div className="dash-fill" style={{ width: `${(n / roles[0][1]) * 100}%`, background: roleColor(role) }} /></div>
              <b>{n}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
