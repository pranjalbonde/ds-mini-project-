// Undirected graph as adjacency lists, with BFS (queue) and DFS (stack) that can skip failed nodes.
class Graph {
  constructor() { this.adj = new Map(); }
  edge(a, b) { for (const [x, y] of [[a, b], [b, a]]) { if (!this.adj.has(x)) this.adj.set(x, []); this.adj.get(x).push(y); } }
  nodes() { return [...this.adj.keys()]; }
  bfs(s, blocked = new Set()) {
    if (blocked.has(s)) return [];
    const seen = new Set([s]), q = [s];
    for (let h = 0; h < q.length; h++) for (const w of this.adj.get(q[h])) if (!seen.has(w) && !blocked.has(w)) { seen.add(w); q.push(w); }
    return q;
  }
  dfs(s, blocked = new Set()) {
    if (blocked.has(s)) return [];
    const seen = new Set(), st = [s], out = [];
    while (st.length) { const u = st.pop(); if (seen.has(u)) continue; seen.add(u); out.push(u); for (const w of this.adj.get(u)) if (!seen.has(w) && !blocked.has(w)) st.push(w); }
    return out;
  }
}
module.exports = Graph;
