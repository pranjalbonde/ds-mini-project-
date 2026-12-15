// Sorting (bubble, insertion, merge, quick) with comparison counters, plus binary search for the archive.
function sortBy(arr, alg, key) {
  const a = [...arr]; let c = 0, res = a;
  const gt = (x, y) => { c++; return x[key] > y[key]; };
  if (alg === 'bubble') { for (let i = 0; i < a.length; i++) { let sw = false; for (let j = 0; j < a.length - i - 1; j++) if (gt(a[j], a[j + 1])) { [a[j], a[j + 1]] = [a[j + 1], a[j]]; sw = true; } if (!sw) break; } }
  else if (alg === 'insertion') { for (let i = 1; i < a.length; i++) { const x = a[i]; let j = i - 1; while (j >= 0 && gt(a[j], x)) { a[j + 1] = a[j]; j--; } a[j + 1] = x; } }
  else if (alg === 'merge') {
    const m = s => { if (s.length < 2) return s; const h = s.length >> 1, l = m(s.slice(0, h)), r = m(s.slice(h)), o = []; let i = 0, j = 0;
      while (i < l.length && j < r.length) o.push(gt(l[i], r[j]) ? r[j++] : l[i++]); return o.concat(l.slice(i), r.slice(j)); };
    res = m(a);
  } else {
    const q = (l, h) => { if (l >= h) return; const p = a[(l + h) >> 1]; let i = l, j = h;
      while (i <= j) { while (gt(p, a[i])) i++; while (gt(a[j], p)) j--; if (i <= j) { [a[i], a[j]] = [a[j], a[i]]; i++; j--; } } q(l, j); q(i, h); };
    q(0, a.length - 1);
  }
  return { sorted: res, comparisons: c };
}
function binarySearch(sortedById, id) {
  let lo = 0, hi = sortedById.length - 1, steps = 0;
  while (lo <= hi) { steps++; const m = (lo + hi) >> 1, v = sortedById[m].id; if (v === id) return { packet: sortedById[m], steps }; v < id ? lo = m + 1 : hi = m - 1; }
  return { packet: null, steps };
}
module.exports = { sortBy, binarySearch };
