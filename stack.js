// Stack-based link-budget evaluator: infix -> postfix (shunting-yard) -> value stack evaluation.
class Stack { constructor() { this.a = []; } push(v) { this.a.push(v); } pop() { if (!this.a.length) throw Error('Invalid expression'); return this.a.pop(); } peek() { return this.a[this.a.length - 1]; } get size() { return this.a.length; } }
const PREC = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };
function toPostfix(expr) {
  const tokens = expr.match(/[A-Za-z_]\w*|\d+\.?\d*|[-+*\/^()]/g);
  if (!tokens) throw Error('Empty expression');
  const ops = new Stack(), out = [];
  for (const t of tokens) {
    if (/^[\w.]+$/.test(t)) out.push(t);
    else if (t === '(') ops.push(t);
    else if (t === ')') { while (ops.size && ops.peek() !== '(') out.push(ops.pop()); if (!ops.size) throw Error('Unbalanced parentheses'); ops.pop(); }
    else { while (ops.size && ops.peek() !== '(' && (PREC[ops.peek()] > PREC[t] || (PREC[ops.peek()] === PREC[t] && t !== '^'))) out.push(ops.pop()); ops.push(t); }
  }
  while (ops.size) { const o = ops.pop(); if (o === '(') throw Error('Unbalanced parentheses'); out.push(o); }
  return out;
}
function evaluate(expr, vars = {}) {
  const postfix = toPostfix(expr), st = new Stack();
  for (const t of postfix) {
    if (/^[\w.]+$/.test(t)) { const v = /^\d/.test(t) ? +t : vars[t]; if (typeof v !== 'number' || isNaN(v)) throw Error('Unknown variable: ' + t); st.push(v); }
    else { const b = st.pop(), a = st.pop(); st.push(t === '+' ? a + b : t === '-' ? a - b : t === '*' ? a * b : t === '/' ? a / b : Math.pow(a, b)); }
  }
  if (st.size !== 1) throw Error('Invalid expression');
  return { postfix: postfix.join(' '), result: +st.pop().toFixed(3) };
}
module.exports = { evaluate };
