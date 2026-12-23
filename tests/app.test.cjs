// Lightweight DOM contract smoke tests; no browser or external packages required.
// These check controller state and event handling, not CSS or browser rendering.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
class Element {
  constructor(tag='div') {
    this.tagName=tag.toUpperCase(); this.textContent=''; this.value=''; this.hidden=false; this.dataset={};
    this.children=[]; this.listeners={}; this.attrs={}; this.style={};
    const classes=new Set();
    this.classList={add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x),toggle:(x,on)=>on?classes.add(x):classes.delete(x)};
  }
  append(...x){this.children.push(...x);}
  replaceChildren(...x){this.children=x;}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(k,fn){(this.listeners[k]??=[]).push(fn);}
  dispatch(k,event={}){for(const fn of this.listeners[k]??[])fn({target:this,...event});}
  closest(selector){return selector==='button'&&this.tagName==='BUTTON'?this:null;}
  remove(){}
  showModal(){this.open=true;}
  close(){this.open=false;}
}
const base=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
const ids=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Element()]));
ids['history-search'].value='';
const shell=new Element();
const document=new Element();
document.getElementById=id=>ids[id];
document.createElement=tag=>new Element(tag);
document.createTextNode=text=>({textContent:text});
document.querySelector=s=>s==='.app-shell'?shell:null;
document.documentElement=new Element('html');
document.body=new Element('body');
const storage=new Map();
const context={window:{NumerisEngine:require('../js/engine.js')},document,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},matchMedia:()=>({matches:true}),setTimeout:()=>0,clearTimeout:()=>{},cancelAnimationFrame:()=>{},console};
vm.runInNewContext(fs.readFileSync(path.join(base,'js','app.js'),'utf8'),context);
const input=(key,value)=>{const b=new Element('button');b.dataset[key]=value;document.dispatch('click',{target:b});};
const type=str=>[...str].forEach(k=>document.dispatch('keydown',{target:document,key:k,preventDefault:()=>{}}));
const result=()=>ids.result.textContent;
assert.equal(result(),'0');
type('2+3*4'); assert.equal(result(),'14');
input('action','equals'); assert.equal(ids['history-count'].textContent,1);
type('+6'); assert.equal(result(),'20'); input('action','equals');
input('memory','store'); assert.equal(ids['memory-number'].textContent,'20');
input('action','clear'); input('memory','recall'); assert.equal(result(),'20');
input('action','clear'); ids['scientific-mode'].dispatch('click'); assert.equal(ids['scientific-grid'].hidden,false);
input('insert','sin(');type('30)');assert.equal(result(),'0.5');
input('action','equals'); assert.equal(ids['history-count'].textContent,3);
ids['history-search'].value='sin';ids['history-search'].dispatch('input');assert.equal(ids['history-list'].children.length,1);
ids['theme-btn'].dispatch('click');assert.equal(document.documentElement.dataset.theme,'light');
input('action','clear');type('1/0');assert.match(result(),/Cannot divide/);
assert.equal(JSON.parse(storage.get('numeris.history')).length,3); assert.equal(JSON.parse(storage.get('numeris.memory')),20);
ids['clear-history'].dispatch('click');assert.equal(ids['history-count'].textContent,0);
console.log('Controller smoke tests passed (mock DOM).');
