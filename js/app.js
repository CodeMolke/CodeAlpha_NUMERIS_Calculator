(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const engine = window.NumerisEngine;
  const store = {
    get(key, fallback) { try { const v = localStorage.getItem('numeris.' + key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem('numeris.' + key, JSON.stringify(value)); } catch { /* App still works in memory. */ } }
  };
  let expression = '', committed = null, lastValue = 0, valid = true, toastTimer;
  let mode = store.get('mode','standard') === 'scientific' ? 'scientific' : 'standard';
  let angle = store.get('angle','DEG') === 'RAD' ? 'RAD' : 'DEG';
  let memory = store.get('memory',0);
  if (typeof memory !== 'number' || !Number.isFinite(memory)) memory=0;
  let history = store.get('history',[]);
  if (!Array.isArray(history)) history=[];
  history=history.filter(x=>x && typeof x.id==='string' && typeof x.expression==='string' && typeof x.result==='string' && Number.isFinite(x.time) && ['DEG','RAD'].includes(x.angle)).slice(0,100);
  const format = engine.canonical;
  function toast(message) {
    $('toast').textContent=message; $('toast').classList.add('show');
    clearTimeout(toastTimer); toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2300);
  }
  function stateText(message, good=true) {
    const el=$('result-state'); el.replaceChildren();
    if(good) { const dot=document.createElement('span'); dot.className='tiny-dot'; el.append(dot); }
    el.append(document.createTextNode(message));
  }
  function preview() {
    $('expression').textContent=committed ? committed.expression+' =' : expression || '0';
    $('expression').scrollLeft=$('expression').scrollWidth;
    const output=$('result'); output.classList.remove('error');
    $('result-prefix').textContent='=';
    if(!expression) { output.textContent='0'; lastValue=0; valid=true; stateText('Ready to calculate'); return; }
    try {
      lastValue=engine.evaluate(expression,angle); valid=true;
      output.textContent=format(lastValue);
      stateText(committed?'Calculation complete':'Live result');
    } catch(error) {
      valid=false;
      if(error.code==='INCOMPLETE') { output.textContent='—'; stateText('Continue typing',false); }
      else { output.textContent=error.message; output.classList.add('error'); stateText('Check expression',false); }
    }
  }
  function append(value) {
    if(committed) {
      if(!['+','−','×','÷','^','%','!'].includes(value)) expression='';
      committed=null;
    }
    if(value==='.' && /(?:^|[^\d.])\d*\.\d*$/.test(expression)) return;
    if(expression.length+value.length>500) { toast('Expression limit reached'); return; }
    expression += value; preview();
  }
  function clear() { expression=''; committed=null; preview(); }
  function remove() {
    committed=null;
    const match=expression.match(/(?:sqrt|sin|cos|tan|log|ln|abs)\($/);
    expression=match?expression.slice(0,-match[0].length):expression.slice(0,-1);
    preview();
  }
  function negate() {
    committed=null;
    if(!expression) expression='−';
    else if(expression==='−') expression='';
    else if(/^−\(.*\)$/.test(expression)) expression=expression.slice(2,-1);
    else if(/^[−-]?\d+(?:\.\d*)?(?:E[+−-]?\d+)?$/.test(expression)) expression=expression.startsWith('−')?expression.slice(1):'−'+expression;
    else expression='−('+expression+')';
    preview();
  }
  function calculate() {
    if(!expression || committed) return;
    try {
      const original=expression;
      const n=engine.evaluate(expression,angle), result=format(n);
      const entry={id:Date.now()+'-'+Math.random().toString(36).slice(2,8),expression:original,result,time:Date.now(),angle};
      history.unshift(entry); history=history.slice(0,100); store.set('history',history);
      committed=entry; expression=result; renderHistory(); preview();
    } catch(error) {
      preview(); const el=$('result'); el.textContent=error.message; el.classList.add('error'); stateText('Check expression',false);
      toast(error.message);
    }
  }
  function setMode(next) {
    mode=next; store.set('mode',mode);
    const sci=mode==='scientific';
    $('scientific-grid').hidden=!sci;
    for(const id of ['standard','scientific']) { const b=$(id+'-mode'), on=id===mode; b.classList.toggle('active',on); b.setAttribute('aria-pressed',String(on)); }
    $('mode-tag').textContent=sci?'SCIENTIFIC':'STANDARD';
  }
  function setAngle(next) {
    angle=next; store.set('angle',angle);
    $('angle-btn').textContent=angle; $('angle-label').textContent=angle;
    preview();
  }
  function setTheme(next) {
    const theme=next==='light'?'light':'dark'; document.documentElement.dataset.theme=theme; store.set('theme',theme);
    $('theme-btn').textContent=theme==='dark'?'☼':'☾';
    $('theme-btn').title=theme==='dark'?'Switch to light theme':'Switch to dark theme';
    $('theme-btn').setAttribute('aria-label',$('theme-btn').title);
  }
  function memoryUI() {
    $('memory-value').textContent='M: '+format(memory); $('memory-number').textContent=format(memory); store.set('memory',memory);
  }
  function memoryAction(action) {
    if(action==='clear') { memory=0; toast('Memory cleared'); }
    else if(action==='recall') { append('('+format(memory)+')'); toast('Memory recalled'); return; }
    else {
      if(!valid) { toast('Calculate a valid result first'); return; }
      let next=action==='store'?lastValue:action==='add'?memory+lastValue:memory-lastValue;
      if(!Number.isFinite(next)) { toast('Memory value is out of range'); return; }
      memory=next; toast('Memory updated');
    }
    memoryUI();
  }
  function emptyHistory(message,description) {
    const wrap=document.createElement('div'); wrap.className='history-empty';
    const symbol=document.createElement('div'); symbol.className='empty-symbol'; symbol.textContent='↶';
    const title=document.createElement('strong'); title.textContent=message;
    const p=document.createElement('p'); p.textContent=description;
    wrap.append(symbol,title,p); return wrap;
  }
  function renderHistory() {
    const list=$('history-list'); list.replaceChildren();
    $('history-count').textContent=history.length;
    $('clear-history').disabled=!history.length; $('export-history').disabled=!history.length;
    const query=$('history-search').value.trim().toLowerCase();
    const filtered=history.filter(x=>(x.expression+' '+x.result).toLowerCase().includes(query));
    if(!filtered.length) {
      list.append(emptyHistory(history.length?'No matching calculations':'No calculations yet',history.length?'Try a different search.':'Your completed calculations will appear here.')); return;
    }
    for(const entry of filtered) {
      const row=document.createElement('div'); row.className='history-item';
      const restore=document.createElement('button'); restore.type='button'; restore.className='restore'; restore.title='Restore calculation';
      const exp=document.createElement('span'); exp.className='his-expr'; exp.textContent=entry.expression+' =';
      const result=document.createElement('span'); result.className='his-result'; result.textContent=entry.result;
      const time=document.createElement('span'); time.className='his-time'; time.textContent=new Date(entry.time).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})+' · '+entry.angle;
      restore.append(exp,result,time);
      restore.addEventListener('click',()=>{ committed=null; expression=entry.expression; setAngle(entry.angle); if(/[a-zπ!^()]/.test(expression))setMode('scientific'); preview(); toast('Calculation restored'); });
      const del=document.createElement('button'); del.type='button'; del.className='remove-history'; del.textContent='×'; del.setAttribute('aria-label','Delete '+entry.expression);
      del.addEventListener('click',()=>{history=history.filter(x=>x.id!==entry.id); store.set('history',history); renderHistory();});
      row.append(restore,del); list.append(row);
    }
  }
  function exportHistory() {
    if(!history.length) return;
    const quote=s=>'"'+String(s).replace(/"/g,'""')+'"';
    const csv=[['Date','Expression','Result','Angle'],...history.map(x=>[new Date(x.time).toISOString(),"'"+x.expression,"'"+x.result,x.angle])].map(row=>row.map(quote).join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a'); a.href=url; a.download='numeris-history.csv'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
    toast('History export started');
  }
  async function copyResult() {
    if(!valid) { toast('No valid result to copy'); return; }
    const value=format(lastValue).replace(/−/g,'-');
    try { await navigator.clipboard.writeText(value); toast('Result copied'); }
    catch {
      const input=document.createElement('textarea'); input.value=value; input.style.position='fixed'; input.style.opacity='0';
      document.body.append(input); input.select(); let ok=false;
      try{ok=document.execCommand('copy');}catch{} input.remove();
      toast(ok?'Result copied':'Copy unavailable in this browser');
    }
  }
  const actions = {
    clear, delete:remove, sign:negate, equals:calculate,
    angle:()=>setAngle(angle==='DEG'?'RAD':'DEG'),
    square:()=>{if(expression){committed=null; expression='('+expression+')^2'; preview();}}
  };
  document.addEventListener('click', event=>{
    const b=event.target.closest('button'); if(!b) return;
    if(b.dataset.insert)append(b.dataset.insert);
    if(b.dataset.action)actions[b.dataset.action]?.();
    if(b.dataset.memory)memoryAction(b.dataset.memory);
  });
  $('standard-mode').addEventListener('click',()=>setMode('standard'));
  $('scientific-mode').addEventListener('click',()=>setMode('scientific'));
  $('theme-btn').addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark'));
  $('help-btn').addEventListener('click',()=>$('help-dialog').showModal());
  $('close-help').addEventListener('click',()=>$('help-dialog').close());
  $('copy-result').addEventListener('click',copyResult);
  $('history-search').addEventListener('input',renderHistory);
  $('clear-history').addEventListener('click',()=>{
    if(!history.length)return;
    history=[];store.set('history',history);renderHistory();toast('History cleared');
  });
  $('export-history').addEventListener('click',exportHistory);
  function flash(selector) {
    const key=document.querySelector(selector); if(key&&!key.closest('[hidden]')){key.classList.add('pressed');setTimeout(()=>key.classList.remove('pressed'),110);}
  }
  document.addEventListener('keydown',event=>{
    if(!introDone) { if(event.key==='Escape')hideIntro(); return; }
    if($('help-dialog').open || event.target.closest('input,textarea,[contenteditable]')) return;
    if(event.altKey && event.key.toLowerCase()==='s') {event.preventDefault();setMode(mode==='standard'?'scientific':'standard');return;}
    if(event.ctrlKey||event.metaKey||event.altKey) return;
    const map={'*':'×','/':'÷','-':'−'};
    const k=map[event.key]||event.key;
    if(/^[0-9.+−×÷()^%!π]$/.test(k)){event.preventDefault();append(k);flash('[data-insert="'+k+'"]');}
    else if(k==='Enter'||k==='='){event.preventDefault();calculate();flash('[data-action="equals"]');}
    else if(k==='Escape'||k==='Delete'){event.preventDefault();clear();flash('[data-action="clear"]');}
    else if(k==='Backspace'){event.preventDefault();remove();flash('[data-action="delete"]');}
  });
  // Cinematic startup: a math-field of animated orbital particles drawn in Canvas.
  const intro=$('intro'), canvas=$('intro-canvas');
  let frame=0, introTimer=0, introDone=false;
  function hideIntro() {
    if(introDone)return; introDone=true; clearTimeout(introTimer); cancelAnimationFrame(frame);
    intro.classList.add('done'); intro.inert=true; document.querySelector('.app-shell').inert=false; setTimeout(()=>intro.remove(),500);
  }
  $('skip-intro').addEventListener('click',hideIntro);
  function startIntro() {
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){hideIntro();return;}
    let context; try {context=canvas.getContext('2d');}catch{}
    if(!context){introTimer=setTimeout(hideIntro,850);return;}
    const start=performance.now();
    const symbols=['π','∑','√','×','÷','+','∞','≠','01','10','∫','ƒ'];
    const particles=Array.from({length:95},(_,i)=>({r:.2+((i*29)%100)/120,a:i*2.39996,s:.2+(i%9)*.07,glyph:symbols[i%symbols.length],size:9+i%10}));
    function draw(now){
      if(introDone)return;
      const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,2);
      if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);}
      context.setTransform(d,0,0,d,0,0);context.fillStyle='#070d13';context.fillRect(0,0,w,h);
      const t=(now-start)/1000, cx=w/2,cy=h/2, radius=Math.min(w,h)*.46, expand=.3+Math.min(t/1.2,1)*.7;
      const glow=context.createRadialGradient(cx,cy,5,cx,cy,radius*1.5);glow.addColorStop(0,'#183d36');glow.addColorStop(.55,'#0b1b21');glow.addColorStop(1,'#070d13');context.fillStyle=glow;context.fillRect(0,0,w,h);
      context.lineWidth=.6;
      for(let i=1;i<=5;i++){context.strokeStyle='rgba(166,239,219,'+(.08+i*.013)+')';context.beginPath();context.ellipse(cx,cy,radius*(.43+i*.18)*expand,radius*(.26+i*.13)*expand,-.45+t*.08,0,Math.PI*2);context.stroke();}
      for(let i=0;i<particles.length;i++){
        const p=particles[i], a=p.a+t*p.s, r=radius*p.r*expand, x=cx+Math.cos(a)*r*1.65,y=cy+Math.sin(a)*r*.99;
        const alpha=.08+.24*Math.abs(Math.sin(i+t));context.fillStyle='rgba(166,239,219,'+alpha+')';
        if(i%3===0){context.font=p.size+'px monospace';context.fillText(p.glyph,x,y);}else{context.fillRect(x,y,1.7,1.7);}
      }
      frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);introTimer=setTimeout(hideIntro,2250);
  }
  setTheme(store.get('theme','dark')); setMode(mode); setAngle(angle); memoryUI(); renderHistory(); startIntro();
})();
