// Hash table on a circular array: linear probing, tombstone deletion, rehash above 70% load.
const TOMB = Symbol('deleted');
class HT {
  constructor(n = 13) { this.n = n; this.a = new Array(n).fill(null); this.count = 0; }
  hash(k) { let h = 5381; for (const ch of k) h = (h * 33 + ch.charCodeAt(0)) % this.n; return h; }
  slot(k) {
    let i = this.hash(k), first = -1;
    for (let j = 0; j < this.n; j++) {
      const s = this.a[i];
      if (s === null) return { i: first < 0 ? i : first, found: false, probes: j + 1 };
      if (s === TOMB) { if (first < 0) first = i; } else if (s.key === k) return { i, found: true, probes: j + 1 };
      i = (i + 1) % this.n;                       // wrap around the array
    }
    return { i: first, found: false, probes: this.n };
  }
  set(k, v) { if ((this.count + 1) / this.n > 0.7) this.grow(); const r = this.slot(k); if (!r.found) this.count++; this.a[r.i] = { key: k, val: v }; }
  get(k) { const r = this.slot(k); return { val: r.found ? this.a[r.i].val : undefined, probes: r.probes }; }
  delete(k) { const r = this.slot(k); if (r.found) { this.a[r.i] = TOMB; this.count--; } return r.found; }
  grow() { const old = this.a.filter(s => s && s !== TOMB); this.n = this.n * 2 + 1; this.a = new Array(this.n).fill(null); this.count = 0; old.forEach(s => this.set(s.key, s.val)); }
  keys() { return this.a.filter(s => s && s !== TOMB).map(s => s.key); }
}
module.exports = HT;
