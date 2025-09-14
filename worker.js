import { MSG } from './messages.js';

// Internal simulation state (placeholder for Part 1; fully expanded in Parts 2–4)
let state = null;
let speed = 1; // 0 pause, 1 normal, 2 fast, 3 ultra
let lastSent = 0;

// Initialize minimal but complete state so UI works immediately
function makeInitialState() {
  const nations = [
    // Placeholder nations so UI is fully functional now; replaced/expanded in Part 2
    { id: 'NX', name: 'Noxia', color: '#1f77b4', personality: 'defensive',
      pop: 20.0, gdp: 250.0, treasury: 50.0, taxRate: 0.22, tech: 1, stability: 0.7,
      income: 0, expenses: 0, supply: 1, units: { army: 4, armor: 1, air: 0, navy: 0 },
      relations: { 'OR': 0 }, wars: [] },
    { id: 'OR', name: 'Orlion', color: '#ff7f0e', personality: 'expansionist',
      pop: 22.0, gdp: 280.0, treasury: 45.0, taxRate: 0.24, tech: 1, stability: 0.68,
      income: 0, expenses: 0, supply: 1, units: { army: 5, armor: 1, air: 0, navy: 0 },
      relations: { 'NX': 0 }, wars: [] }
  ];
  return {
    time: { day: 0 },
    nations,
    events: [],
    scoreboard: { domination: 0, economy: 0, alliance: 0 },
  };
}

function snapshot(speedVal) {
  return {
    time: { ...state.time },
    speed: speedVal,
    nations: state.nations.map(n => ({
      id: n.id, name: n.name, color: n.color, personality: n.personality,
      pop: n.pop, gdp: n.gdp, treasury: n.treasury, taxRate: n.taxRate,
      tech: n.tech, stability: n.stability, income: n.income, expenses: n.expenses,
      supply: n.supply, units: { ...n.units }, relations: { ...n.relations }, wars: [...n.wars],
    })),
    events: state.events.map(e => ({
      id: e.id, title: e.title, text: e.text, day: e.day,
      options: e.options.map(o => ({ id: o.id, text: o.text }))
    })),
    scoreboard: { ...state.scoreboard },
  };
}

function sendSnapshot() {
  if (!state) return;
  postMessage({ type: MSG.SNAPSHOT, payload: snapshot(speed) });
}

function log(text) {
  postMessage({ type: MSG.LOG, payload: { day: state.time.day, text } });
}

onmessage = (ev) => {
  const msg = ev.data;
  switch (msg.type) {
    case MSG.INIT: {
      state = makeInitialState();
      sendSnapshot();
      break;
    }
    case MSG.LOAD: {
      // Load a previously saved snapshot into live state
      const s = msg.payload;
      if (s && s.nations && s.time) {
        state = {
          time: { day: s.time.day || 0 },
          nations: s.nations.map(n => ({
            id: n.id, name: n.name, color: n.color, personality: n.personality,
            pop: n.pop, gdp: n.gdp, treasury: n.treasury, taxRate: n.taxRate,
            tech: n.tech, stability: n.stability, income: n.income, expenses: n.expenses,
            supply: n.supply, units: { ...n.units }, relations: { ...n.relations }, wars: [...n.wars],
          })),
          events: Array.isArray(s.events) ? s.events.map(e => ({
            id: e.id, title: e.title, text: e.text, day: e.day,
            options: e.options?.map(o => ({ id: o.id, text: o.text })) || []
          })) : [],
          scoreboard: { ...(s.scoreboard || { domination: 0, economy: 0, alliance: 0 }) },
        };
        log('Loaded saved game.');
        sendSnapshot();
      } else {
        log('Load payload invalid.');
      }
      break;
    }
    case MSG.SPEED:
      speed = Math.max(0, Math.min(3, msg.payload.speed|0));
      break;
    case MSG.ACTION:
      handleAction(msg.payload);
      sendSnapshot();
      break;
    default:
      break;
  }
};

function handleAction({ action, data, nationId }) {
  if (!state) return;
  const n = state.nations.find(x => x.id === nationId) || state.nations[0];

  switch (action) {
    case 'INVEST':
      if (n.treasury >= (data?.amount ?? 0)) {
        const amt = data.amount;
        n.treasury -= amt;
        n.gdp += amt * 0.8;
        n.stability = Math.min(1, n.stability + 0.01);
        log(`${n.name} invested $${amt}B in the economy.`);
      }
      break;
    case 'SET_TAX':
      n.taxRate = clamp(n.taxRate + (data?.delta ?? 0), 0.05, 0.5);
      log(`${n.name} adjusted taxes to ${(n.taxRate*100|0)}%.`);
      break;
    case 'RECRUIT':
      if (n.treasury >= (data?.cost ?? 0)) {
        n.treasury -= data.cost;
        n.units[data.type] = (n.units[data.type] || 0) + 1;
        log(`${n.name} recruited ${data.type}.`);
      }
      break;
    case 'IMPROVE_REL': {
      const targetId = data?.targetId;
      if (targetId && n.treasury >= (data?.cost ?? 0)) {
        n.treasury -= data.cost;
        n.relations[targetId] = Math.min(100, (n.relations[targetId] ?? 0) + (data.amount ?? 0));
        log(`${n.name} improved relations with ${targetId} to ${n.relations[targetId]}.`);
      }
      break;
    }
    case 'ALLY': {
      const targetId = data?.targetId;
      if (targetId) {
        n.relations[targetId] = Math.max(0, (n.relations[targetId] ?? 0));
        log(`${n.name} proposed an alliance to ${targetId}.`);
      }
      break;
    }
    case 'DECLARE_WAR': {
      const targetId = data?.targetId;
      if (targetId && !n.wars.includes(targetId)) {
        n.wars.push(targetId);
        const t = state.nations.find(x => x.id === targetId);
        if (t && !t.wars.includes(n.id)) t.wars.push(n.id);
        log(`${n.name} declared war on ${t?.name || targetId}!`);
      }
      break;
    }
    case 'RESEARCH': {
      // Simple placeholder improvement; real tech system arrives later
      if (n.treasury >= 10) {
        n.treasury -= 10;
        n.tech = Math.min(5, n.tech + 1);
        log(`${n.name} advanced to Tech Tier ${n.tech}.`);
      }
      break;
    }
    case 'EVENT_CHOICE': {
      // Placeholder: resolve by removing event
      const idx = state.events.findIndex(e => e.id === data?.eventId);
      if (idx >= 0) {
        const ev = state.events[idx];
        state.events.splice(idx, 1);
        log(`Event resolved: ${ev.title}`);
      }
      break;
    }
    default:
      break;
  }
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

// Tick loop (kept ultra light in Part 1; real systems in later parts)
let acc = 0;
let last = performance.now();
function loop(now) {
  const dt = now - last; last = now;
  const base = 250; // ms per tick at speed 1
  acc += dt * speed;
  while (acc >= base) {
    tickOnce();
    acc -= base;
  }
  if (now - lastSent > 150) {
    sendSnapshot(); lastSent = now;
  }
  setTimeout(() => loop(performance.now()), 16);
}
loop(performance.now());

function tickOnce() {
  state.time.day += 1;

  // Minimal economy placeholder so UI feels alive
  for (const n of state.nations) {
    const baseIncome = n.gdp * 0.02 + n.pop * 0.01;
    const income = baseIncome * (n.taxRate * 2.0);
    const upkeep = (n.units.army*0.05 + n.units.armor*0.08 + n.units.air*0.1 + n.units.navy*0.12);
    const admin = (n.gdp * 0.005) + (n.pop * 0.002);
    const expenses = upkeep + admin;

    n.income = round1(income);
    n.expenses = round1(expenses);
    n.treasury = round1(n.treasury + income - expenses);
    const taxPressure = (n.taxRate - 0.2);
    n.stability = clamp01(n.stability - taxPressure * 0.001 + 0.0005);
    const growth = 0.0005 + (n.stability - 0.5) * 0.001 + n.tech * 0.0002;
    n.gdp = round1(Math.max(0, n.gdp * (1 + growth)));
    const popGrowth = 0.0002 + (n.stability - 0.5) * 0.0002;
    n.pop = round1(Math.max(1, n.pop * (1 + popGrowth)));
  }

  // Example rotating micro-event to demonstrate Events panel behavior
  if (state.time.day % 300 === 0) {
    state.events.push({
      id: `ev-${state.time.day}`,
      title: 'Industrial Boom',
      text: 'Local entrepreneurs request subsidies to boost production.',
      day: state.time.day,
      options: [
        { id: 'subsidize', text: 'Subsidize (-$10, +GDP)' },
        { id: 'decline', text: 'Decline (No change)' }
      ]
    });
  }

  // Auto-resolve one event if chosen via ACTION; here we simulate passive decay
  if (state.events.length > 3) state.events.shift();

  // Fake scoreboard drift
  const t = state.time.day;
  state.scoreboard = {
    domination: (Math.sin(t/400) * 20 + 50) | 0,
    economy: (Math.cos(t/380) * 20 + 50) | 0,
    alliance: (Math.sin(t/520 + 1) * 20 + 50) | 0,
  };
}

function round1(x) { return Math.round(x * 10) / 10; }
function clamp01(v) { return Math.max(0, Math.min(1, v)); }
