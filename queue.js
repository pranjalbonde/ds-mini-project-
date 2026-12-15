// Static circular queue: fixed RF time-slots, front/rear wrap with modulo.
class CQ {
  constructor(n) { this.a = new Array(n).fill(null); this.n = n; this.f = 0; this.r = -1; this.c = 0; }
  isFull() { return this.c === this.n; }
  enqueue(v) { if (this.isFull()) return false; this.r = (this.r + 1) % this.n; this.a[this.r] = v; this.c++; return true; }
  dequeue() { if (!this.c) return null; const v = this.a[this.f]; this.a[this.f] = null; this.f = (this.f + 1) % this.n; this.c--; return v; }
  snapshot() { return { slots: this.a.map(p => p ? `${p.mode} #${p.id}` : null), front: this.f, rear: this.r, count: this.c }; }
}
module.exports = CQ;
