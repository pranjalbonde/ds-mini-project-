// Mission core: owns the state and wires every data structure into the radio traffic workflow.
const SLL = require('./ds/sll'), CQ = require('./ds/queue'), BST = require('./ds/bst'), HT = require('./ds/hash'), Graph = require('./ds/graph');
const { evaluate } = require('./ds/stack'), { sortBy, binarySearch } = require('./ds/sort');

const MODES = {
  'TT&C': { pri: 1, watt: 0.3, node: 'TTC', size: [60, 200] },
  SSTV: { pri: 2, watt: 0.8, node: 'SSTV', size: [2500, 7000] },
  Codec2: { pri: 3, watt: 1.0, node: 'C2', size: [400, 1800] },
  M17: { pri: 4, watt: 1.2, node: 'M17', size: [500, 2400] },
};
const CMDS = { BEACON: 'Queue a TT&C beacon packet', SAFE_MODE: 'Restrict downlink to TT&C only', NORMAL: 'Return to normal multi-mode operation', PURGE: 'Delete delivered packets from the store', STATUS: 'Report current state' };

const S = { packets: [], log: new SLL(), dict: new HT(13), graph: new Graph(), failed: new Set(), safe: false, margin: null, seq: 0 };
[['FC', 'PWR'], ['FC', 'RF'], ['FC', 'CAM'], ['FC', 'TTC'], ['FC', 'SSTV'], ['FC', 'C2'], ['FC', 'M17'], ['PWR', 'RF'], ['PWR', 'CAM'], ['CAM', 'SSTV'], ['TTC', 'RF'], ['SSTV', 'RF'], ['C2', 'RF'], ['M17', 'RF'], ['RF', 'ANT']].forEach(e => S.graph.edge(...e));
Object.entries(CMDS).forEach(([k, v]) => S.dict.set(k, v));
Object.entries(MODES).forEach(([k, v]) => S.dict.set('MODE:' + k, v));

const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const log = msg => S.log.addTail({ t: new Date().toISOString().slice(11, 19), msg });

function addPacket(mode, size) {
  const m = MODES[mode]; if (!m) throw Error('Unknown mode');
  size = Math.round(+size || R(...m.size)); if (size < 1 || size > 20000) throw Error('Size must be 1 to 20000 bytes');
  const p = { id: ++S.seq, mode, size, pri: m.pri, status: 'pending' }; S.packets.push(p); return p;
}
log('Deployment confirmed by SomaiyaPod, commissioning complete');
for (let i = 0; i < 12; i++) addPacket(['TT&C', 'TT&C', 'SSTV', 'Codec2', 'M17', 'M17'][R(0, 5)]);

// A mode can transmit only if the antenna can reach its module (DFS) and the flight computer can command it (BFS).
function paths() {
  const down = new Set(S.graph.dfs('ANT', S.failed)), cmd = new Set(S.graph.bfs('FC', S.failed));
  return Object.keys(MODES).filter(m => down.has(MODES[m].node) && cmd.has(MODES[m].node));
}
function state() {
  return {
    packets: S.packets.slice(-80), log: S.log.toArray().slice(-60), usable: paths(), safe: S.safe, margin: S.margin,
    nodes: S.graph.nodes().map(n => ({ n, failed: S.failed.has(n) })),
    commands: S.dict.keys().filter(k => !k.startsWith('MODE:')).map(k => ({ k, d: S.dict.get(k).val })),
    dict: { slots: S.dict.n, used: S.dict.count },
  };
}
function budget(expr, vars) {
  const r = evaluate(String(expr || ''), vars || {}); S.margin = +(r.result + 120).toFixed(2);
  log(`Link budget evaluated: margin ${S.margin} dB`);
  return { ...r, margin: S.margin, verdict: S.margin >= 5 ? 'Healthy link: all modes allowed' : 'Weak link: TT&C only' };
}
function toggle(node) {
  if (!S.graph.adj.has(node)) throw Error('Unknown subsystem');
  S.failed.has(node) ? S.failed.delete(node) : S.failed.add(node);
  log(`Subsystem ${node} marked ${S.failed.has(node) ? 'FAILED' : 'healthy'}; usable modes: ${paths().join(', ') || 'none'}`);
  return state();
}
function command(code) {
  const k = String(code || '').trim().toUpperCase(), { val, probes } = S.dict.get(k);
  if (val === undefined) { log(`Rejected unknown command "${k}"`); return { ok: false, msg: `Unknown command "${k}" (${probes} probes)` }; }
  if (k === 'SAFE_MODE') S.safe = true; else if (k === 'NORMAL') S.safe = false;
  else if (k === 'BEACON') addPacket('TT&C'); else if (k === 'PURGE') S.packets = S.packets.filter(p => p.status !== 'sent');
  log(`Command ${k} executed`);
  return { ok: true, msg: `${k}: ${val} (found in ${probes} probe${probes > 1 ? 's' : ''})`, state: state() };
}
function archive({ key = 'size', alg = 'quick', find }) {
  if (!['size', 'pri', 'id'].includes(key) || !['bubble', 'insertion', 'merge', 'quick'].includes(alg)) throw Error('Bad sort options');
  const { sorted, comparisons } = sortBy(S.packets, alg, key);
  return { sorted: sorted.slice(0, 40), comparisons, found: find ? binarySearch(S.packets, +find) : null };  // store is id-ordered
}

function runPass(o) {
  const rate = Math.max(1, o.rate * o.quality / 100), W = o.window, E = o.energy, events = [], usable = paths();
  const ttcOnly = S.safe || (S.margin !== null && S.margin < 5), q = new CQ(6), bst = new BST(), st = {};
  let t = 0, en = 0, last = '', low = false;
  const ev = (msg, kind) => { events.push({ t: +t.toFixed(1), msg, kind, q: q.snapshot() }); log(msg); };
  const pending = S.packets.filter(p => p.status === 'pending');
  pending.forEach(p => { bst.insert(p.pri * 1e6 + p.id, p); (st[p.mode] = st[p.mode] || { sent: 0, total: 0 }).total++; });
  ev(`AOS: ${pending.length} packets indexed, rate ${rate.toFixed(0)} B/s${ttcOnly ? ', TT&C-only restriction active' : ''}`, 'info');
  if (!usable.length) ev('No downlink path to the antenna: pass aborted, data kept for next pass', 'bad');
  else while (bst.size || q.c) {
    while (!q.isFull() && bst.size) q.enqueue(bst.popMin());
    const p = q.dequeue(), cfg = S.dict.get('MODE:' + p.mode).val, dt = p.size / rate, e = cfg.watt * dt, crit = p.pri === 1;
    if (!low && en > 0.85 * E) { low = true; ev('Watchdog: power low, only TT&C is guaranteed now', 'warn'); }
    const why = !usable.includes(p.mode) ? 'module unreachable' : (ttcOnly && !crit) ? 'restricted to TT&C' : t + dt > W ? 'pass window exhausted' : (!crit && en + e > E) ? 'power budget exhausted' : '';
    if (why) { ev(`DEFER ${p.mode} #${p.id}: ${why}`, 'warn'); continue; }
    if (p.mode !== last) { ev(`Mode switch: ${last || 'idle'} to ${p.mode}`, 'info'); last = p.mode; }
    t += dt; en += e; p.status = 'sent'; st[p.mode].sent++; ev(`TX ${p.mode} #${p.id}, ${p.size} B, ${e.toFixed(1)} J`, 'ok');
  }
  ev('LOS: pass ended', 'info');
  const tt = st['TT&C'] || { sent: 0, total: 0 };
  return { events, stats: st, time: +t.toFixed(1), energy: +en.toFixed(1), window: W, budget: E, ttcOk: tt.sent === tt.total };
}
module.exports = { MODES, state, addPacket, budget, toggle, command, archive, runPass };
