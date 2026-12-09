// Spaced repetition scheduler (Anki-style SM-2 variant).
// Card: { s: 'learn'|'review'|'relearn', due (ms), ivl (days), ease, step, reps, lapses, last (ms) }
'use strict';

const SRS = (() => {
  const MIN = 60 * 1000, DAY = 24 * 60 * MIN;
  const LEARN = [1, 10];   // minutes
  const RELEARN = [10];    // minutes
  const DAY_START_HOUR = 4; // a new study day starts at 4 am

  function dayStart(now) {
    const d = new Date(now);
    if (d.getHours() < DAY_START_HOUR) d.setDate(d.getDate() - 1);
    d.setHours(DAY_START_HOUR, 0, 0, 0);
    return d.getTime();
  }
  const nextDayStart = now => { const d = new Date(dayStart(now)); d.setDate(d.getDate() + 1); return d.getTime(); };
  const dueInDays = (now, days) => { const d = new Date(dayStart(now)); d.setDate(d.getDate() + days); return d.getTime(); };
  const dayKey = now => { const d = new Date(dayStart(now)); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

  function fuzz(ivl) {
    if (ivl < 3) return ivl;
    const spread = Math.max(1, Math.round(ivl * 0.05));
    return ivl + Math.floor(Math.random() * (spread * 2 + 1)) - spread;
  }

  // grade: 1 Again, 2 Hard, 3 Good, 4 Easy. Returns { card, wait } where wait is minutes or days for the label.
  function schedule(card0, grade, now, noFuzz) {
    const c = card0 ? { ...card0 } : { s: 'new', due: 0, ivl: 0, ease: 2.5, step: 0, reps: 0, lapses: 0, last: 0 };
    c.reps++; c.last = now;
    const graduate = days => { c.s = 'review'; c.ivl = Math.min(3650, days); c.step = 0; c.due = dueInDays(now, c.ivl); };

    if (c.s === 'new' || c.s === 'learn' || c.s === 'relearn') {
      const relearn = c.s === 'relearn';
      const steps = relearn ? RELEARN : LEARN;
      if (c.s === 'new') { c.s = 'learn'; c.step = 0; }
      if (grade === 1) { c.step = 0; c.due = now + steps[0] * MIN; }
      else if (grade === 2) {
        const wait = c.step === 0 && steps.length > 1 ? (steps[0] + steps[1]) / 2 : steps[c.step] * 1.5;
        c.due = now + wait * MIN;
      } else if (grade === 3) {
        c.step++;
        if (c.step >= steps.length) graduate(relearn ? Math.max(1, c.ivl) : 1);
        else c.due = now + steps[c.step] * MIN;
      } else {
        graduate(relearn ? Math.max(2, c.ivl + 1) : 4);
      }
      return c;
    }

    // review
    const ivl = c.ivl || 1;
    if (grade === 1) {
      c.lapses++; c.ease = Math.max(1.3, c.ease - 0.2);
      c.ivl = Math.max(1, Math.round(ivl * 0.5));
      c.s = 'relearn'; c.step = 0; c.due = now + RELEARN[0] * MIN;
      return c;
    }
    let next;
    if (grade === 2) { c.ease = Math.max(1.3, c.ease - 0.15); next = Math.max(ivl + 1, Math.round(ivl * 1.2)); }
    else if (grade === 3) { next = Math.max(ivl + 1, Math.round(ivl * c.ease)); }
    else { next = Math.max(ivl + 2, Math.round(ivl * c.ease * 1.3)); c.ease += 0.15; }
    graduate(noFuzz ? next : fuzz(next));
    return c;
  }

  function label(card, now) {
    const ms = card.due - now;
    if (card.s !== 'review') {
      const m = Math.max(1, Math.round(ms / MIN));
      return m < 60 ? m + 'm' : Math.round(m / 60) + 'h';
    }
    const d = card.ivl;
    if (d < 31) return d + 'd';
    if (d < 365) return (d / 30).toFixed(d < 300 ? 1 : 0).replace('.0', '') + 'mo';
    return (d / 365).toFixed(1).replace('.0', '') + 'y';
  }

  const preview = (card, now) => [1, 2, 3, 4].map(g => label(schedule(card, g, now, true), now));

  return { schedule, preview, dayStart, nextDayStart, dayKey, MIN, DAY };
})();
