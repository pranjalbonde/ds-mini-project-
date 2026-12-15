// Priority index: a BST whose nodes use the doubly-linked-list layout (prev = left child, next = right child).
// Key = priority * 1e6 + packet id, so the leftmost node is always the most urgent, oldest packet.
class BST {
  constructor() { this.root = null; this.size = 0; }
  insert(key, val) {
    const x = { key, val, prev: null, next: null }; this.size++;
    if (!this.root) { this.root = x; return; }
    let c = this.root;
    for (;;) { const d = key < c.key ? 'prev' : 'next'; if (!c[d]) { c[d] = x; return; } c = c[d]; }
  }
  popMin() {
    if (!this.root) return null;
    let p = null, c = this.root;
    while (c.prev) { p = c; c = c.prev; }
    if (p) p.prev = c.next; else this.root = c.next;
    this.size--; return c.val;
  }
}
module.exports = BST;
