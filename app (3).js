const $ = i => document.getElementById(i);
const CL = { 'TT&C': '#5be39b', SSTV: '#ffc247', Codec2: '#5cc8ff', M17: '#c79bff' };
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const badge = m => `<span class="b" style="background:${CL[m]}">${m}</span>`;
async function api(path, body) {
  const r = await fetch('/api/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined);
  const j = await r.json(); if (!r.ok) throw Error(j.error); return j;
}
const guard = (out, fn) => async () => { try { await fn(); } catch (e) { $(out).className = 'msg bad'; $(out).textContent = e.message; } };
function drawSlots(q) {
  const s = q ? q.slots : Array(6).fill(null);
  $('slots').innerHTML = s.map((x, i) => `<div class="sl${x ? ' on' : ''}"><small>${i}${q && q.count && i === q.front ? ' front' : ''}${q && q.count && i === q.rear ? ' rear' : ''}</small>${x ? esc(x) : 'empty'}</div>`).join('');
}
function draw(s) {
  $('pills').innerHTML = `<span class="pill">Usable modes: ${s.usable.join(', ') || 'none'}</span><span class="pill">${s.safe ? 'Safe mode' : 'Normal mode'}</span><span class="pill">Margin: ${s.margin === null ? 'not set' : s.margin + ' dB'}</span>`;
  $('usable').textContent = s.usable.length ? 'Antenna can reach: ' + s.usable.join(', ') : 'No radio mode can reach the antenna.';
  $('nodes').innerHTML = s.nodes.map(n => `<button class="chip${n.failed ? ' bad' : ''}" data-n="${n.n}">${n.n}</button>`).join('');
  $('pk').innerHTML = '<tr><th>ID<th>Mode<th>Size (B)<th>Priority<th>Status</tr>' + s.packets.slice().reverse().map(p => `<tr><td>${p.id}<td>${badge(p.mode)}<td>${p.size}<td>${p.pri}<td class="${p.status === 'sent' ? 'ok' : ''}">${p.status}</tr>`).join('');
  $('cmds').innerHTML = s.commands.map(c => `<button class="chip" data-c="${c.k}" title="${esc(c.d)}">${c.k}</button>`).join('');
  $('dictInfo').textContent = `Dictionary: ${s.dict.used} entries in ${s.dict.slots} slots`;
  $('log').innerHTML = s.log.map(l => `${l.t}  ${esc(l.msg)}`).join('<br>'); $('log').scrollTop = 1e9;
}
const load = async () => draw(await api('state'));
$('nodes').onclick = async e => { const n = e.target.dataset.n; if (n) draw(await api('subsystem', { node: n })); };
$('cmds').onclick = e => { if (e.target.dataset.c) { $('cmd').value = e.target.dataset.c; $('send').click(); } };
$('addp').onclick = guard('cmdOut', async () => draw(await api('packets', { mode: $('pm').value, size: $('ps').value })));
$('bud').onclick = guard('budOut', async () => {
  const vars = {}; $('vars').value.split(',').forEach(p => { const [k, v] = p.split('='); if (k) vars[k.trim()] = +v; });
  const r = await api('budget', { expr: $('expr').value, vars });
  $('budOut').className = 'msg'; $('budOut').innerHTML = `Postfix: ${esc(r.postfix)}<br>Received level ${r.result} dBm, margin <b class="${r.margin >= 5 ? 'ok' : 'bad'}">${r.margin} dB</b>. ${r.verdict}.`; load();
});
$('send').onclick = guard('cmdOut', async () => { const r = await api('command', { code: $('cmd').value }); $('cmdOut').className = 'msg ' + (r.ok ? 'ok' : 'bad'); $('cmdOut').textContent = r.msg; load(); });
$('sort').onclick = $('find').onclick = guard('arOut', async () => {
  const f = event.target.id === 'find' ? $('fid').value : '';
  const r = await api(`archive?key=${$('ak').value}&alg=${$('aa').value}&find=${f}`);
  $('arOut').className = 'msg'; $('arOut').textContent = f ? (r.found.packet ? `Packet #${f} found by binary search in ${r.found.steps} step(s): ${r.found.packet.mode}, ${r.found.packet.size} B, ${r.found.packet.status}` : `Packet #${f} not found (${r.found.steps} step(s))`) : `${$('aa').value} sort by ${$('ak').value}: ${r.comparisons} comparisons`;
  $('ar').innerHTML = '<tr><th>ID<th>Mode<th>Size (B)<th>Priority<th>Status</tr>' + r.sorted.map(p => `<tr><td>${p.id}<td>${badge(p.mode)}<td>${p.size}<td>${p.pri}<td>${p.status}</tr>`).join('');
});
$('run').onclick = guard('flow', async () => {
  $('run').disabled = true; $('flow').innerHTML = ''; $('stats').innerHTML = '';
  const r = await api('pass', { rate: $('rate').value, quality: $('qual').value, window: $('win').value, energy: $('en').value });
  for (const e of r.events) {
    drawSlots(e.q); $('flow').insertAdjacentHTML('beforeend', `<div class="${e.kind}">[${e.t}s] ${esc(e.msg)}</div>`); $('flow').scrollTop = 1e9;
    await new Promise(z => setTimeout(z, 90));
  }
  $('stats').innerHTML = Object.entries(r.stats).map(([m, s]) => `<div>${badge(m)}<b>${s.sent} / ${s.total}</b>delivered</div>`).join('') +
    `<div>Window<b>${r.time} / ${r.window} s</b></div><div>Energy<b>${r.energy} / ${r.budget} J</b></div><div>TT&amp;C fail-safe<b class="${r.ttcOk ? 'ok' : 'bad'}">${r.ttcOk ? 'held' : 'FAILED'}</b></div>`;
  $('run').disabled = false; load();
});
drawSlots(); load();
