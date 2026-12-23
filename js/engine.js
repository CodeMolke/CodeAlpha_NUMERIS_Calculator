/* NUMERIS expression engine — recursive descent, no eval or Function. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NumerisEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const names = new Set(['sin','cos','tan','log','ln','sqrt','abs','π','pi','e']);
  class CalcError extends Error {
    constructor(message, code = 'INVALID') { super(message); this.name = 'CalcError'; this.code = code; }
  }
  function tokenize(input) {
    const s = String(input).replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
    if (s.length > 500) throw new CalcError('Expression too long');
    const tokens = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/[0-9.]/.test(c)) {
        // Scientific notation uses uppercase E, avoiding ambiguity with Euler's constant.
        const m = s.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:E[+-]?\d+)?/);
        if (!m) throw new CalcError('Enter a valid decimal', i === s.length - 1 ? 'INCOMPLETE' : 'INVALID');
        const n = Number(m[0]);
        if (!Number.isFinite(n)) throw new CalcError('Number out of range');
        tokens.push({type:'number',value:n}); i += m[0].length;
      } else if (c === 'π') { tokens.push({type:'constant',value:'π'}); i++; }
      else if (/[a-z]/i.test(c)) {
        const m = s.slice(i).match(/^[a-z]+/i)[0].toLowerCase();
        if (!names.has(m)) throw new CalcError('Unknown symbol: ' + m);
        tokens.push({type:['e','pi'].includes(m)?'constant':'function',value:m}); i += m.length;
      } else if ('+-*/^()%!'.includes(c)) { tokens.push({type:c,value:c}); i++; }
      else throw new CalcError('Unsupported character: ' + c);
    }
    // Support 2π, 2(3+4), (2)(3), and 2sin(30). Do not join malformed decimals.
    const result = [];
    for (const t of tokens) {
      const prev = result[result.length - 1];
      if (prev && prev.type === 'number' && t.type === 'number') throw new CalcError('Missing operator');
      const left = prev && ['number','constant',')','%','!'].includes(prev.type);
      const right = ['number','constant','(','function'].includes(t.type);
      if (left && right) result.push({type:'*',value:'*'});
      result.push(t);
    }
    result.push({type:'EOF'});
    return result;
  }
  function evaluate(expression, angle = 'DEG') {
    const tokens = tokenize(expression);
    let index = 0;
    const peek = () => tokens[index].type;
    const take = () => tokens[index++];
    const accept = t => peek() === t ? (take(), true) : false;
    const finite = n => { if (!Number.isFinite(n)) throw new CalcError('Result out of range'); return n; };
    function expect(t) { if (!accept(t)) throw new CalcError(peek() === 'EOF' ? 'Complete the expression' : 'Expected ' + t, peek() === 'EOF' ? 'INCOMPLETE' : 'INVALID'); }
    function sum() {
      let n = product();
      while (peek() === '+' || peek() === '-') {
        const op = take().type, rhs = product();
        n = finite(op === '+' ? n + rhs : n - rhs);
      }
      return n;
    }
    function product() {
      let n = unary();
      while (peek() === '*' || peek() === '/') {
        const op = take().type, rhs = unary();
        if (op === '/' && rhs === 0) throw new CalcError('Cannot divide by zero', 'DIV_ZERO');
        n = finite(op === '*' ? n * rhs : n / rhs);
      }
      return n;
    }
    function unary() {
      if (accept('+')) return unary();
      if (accept('-')) return -unary();
      return power();
    }
    function power() {
      const n = postfix();
      return accept('^') ? finite(Math.pow(n, unary())) : n;
    }
    function postfix() {
      let n = atom();
      while (peek() === '%' || peek() === '!') {
        if (accept('%')) n /= 100;
        else {
          take();
          if (n < 0 || !Number.isInteger(n) || n > 170) throw new CalcError('Factorial requires an integer from 0 to 170');
          let f = 1; for (let i = 2; i <= n; i++) f *= i; n = f;
        }
      }
      return n;
    }
    function atom() {
      const token = take();
      if (token.type === 'number') return token.value;
      if (token.type === 'constant') return token.value === 'e' ? Math.E : Math.PI;
      if (token.type === '(') { const n = sum(); expect(')'); return n; }
      if (token.type === 'function') {
        expect('('); const n = sum(); expect(')');
        const r = angle === 'DEG' ? n * Math.PI / 180 : n;
        switch (token.value) {
          case 'sin': return Math.sin(r);
          case 'cos': return Math.cos(r);
          case 'tan': if (Math.abs(Math.cos(r)) < 1e-14) throw new CalcError('Tangent is undefined'); return Math.tan(r);
          case 'sqrt': if (n < 0) throw new CalcError('Square root requires a non-negative number'); return Math.sqrt(n);
          case 'log': if (n <= 0) throw new CalcError('Log requires a positive number'); return Math.log10(n);
          case 'ln': if (n <= 0) throw new CalcError('Log requires a positive number'); return Math.log(n);
          case 'abs': return Math.abs(n);
        }
      }
      throw new CalcError(token.type === 'EOF' ? 'Complete the expression' : 'Unexpected operator', token.type === 'EOF' ? 'INCOMPLETE' : 'INVALID');
    }
    if (peek() === 'EOF') throw new CalcError('Enter a number', 'INCOMPLETE');
    const value = finite(sum());
    if (peek() !== 'EOF') throw new CalcError('Unexpected symbol');
    return Object.is(value,-0) ? 0 : value;
  }
  function canonical(value) {
    if (!Number.isFinite(value)) throw new CalcError('Result out of range');
    // 15 significant digits removes common binary floating-point artifacts
    // while remaining within JS number precision.
    return String(Number(value.toPrecision(15))).replace(/e/g,'E').replace(/-/g,'−');
  }
  return {evaluate, canonical, CalcError};
});
