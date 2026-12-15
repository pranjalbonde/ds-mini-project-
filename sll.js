// Singly linked list with a tail pointer: O(1) append. Used for the mission event log.
class SLL {
  constructor() { this.head = null; this.tail = null; this.size = 0; }
  addTail(v) { const n = { v, next: null }; if (this.tail) this.tail.next = n; else this.head = n; this.tail = n; this.size++; }
  toArray() { const a = []; for (let c = this.head; c; c = c.next) a.push(c.v); return a; }
}
module.exports = SLL;
