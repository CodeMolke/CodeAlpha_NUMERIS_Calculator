const assert = require('node:assert/strict');
const {evaluate, canonical} = require('../js/engine.js');
const near = (expr,expected,angle) => {
  const actual=evaluate(expr,angle);
  assert.ok(Math.abs(actual-expected) <= 1e-12 * Math.max(1,Math.abs(expected)), expr+': '+actual);
};
[
 ['2+3×4',14],['(2+3)×4',20],['8÷2',4],['9−12',-3],['0.1+0.2',.3],
 ['-2^2',-4],['(-2)^2',4],['2^3^2',512],['2^-3',.125],['2(3+4)',14],
 ['2π',2*Math.PI],['50%',.5],['200×10%',20],['5!',120],['0!',1],
 ['sqrt(81)',9],['sin(30)',.5],['cos(60)',.5],['tan(45)',1],['log(1000)',3],['ln(e)',1],['abs(-4)',4],
 ['1E−7+1E−7',2e-7],['.5+.25',.75],['3×−2',-6]
].forEach(([x,y])=>near(x,y));
near('sin(π÷2)',1,'RAD');
for(const expr of ['1/0','sqrt(-1)','(-3)!','171!','1..2','2+','(2+3','unknown(1)','log(0)','tan(90)','1E999','1+alert(1)']){
  assert.throws(()=>evaluate(expr),undefined,expr);
}
assert.equal(canonical(evaluate('0.1+0.2')),'0.3');
assert.equal(canonical(1e-20),'1E−20');
console.log('40 engine checks passed.');
