'use strict';
/* append/replaceChildren aceitam arrays (achata) */
['append','replaceChildren'].forEach(m=>{const o=Element.prototype[m];Element.prototype[m]=function(...a){return o.apply(this,a.flat(Infinity).filter(x=>x!=null&&x!==false));};});
/* ---------- helpers ---------- */
const $=(s,r=document)=>r.querySelector(s);
function mk(ns,tag,props,kids){
  const el=ns?document.createElementNS(ns,tag):document.createElement(tag);
  for(const k in props||{}){const v=props[k];
    if(v==null||v===false)continue;
    if(k==='class')el.setAttribute('class',v);
    else if(k.startsWith('on'))el.addEventListener(k.slice(2),v);
    else if(k==='html')el.innerHTML=v;
    else el.setAttribute(k,v===true?'':v);}
  kids.flat(Infinity).forEach(c=>{if(c!=null&&c!==false)el.append(c.nodeType?c:document.createTextNode(c));});
  return el;}
const h=(t,p,...k)=>mk(null,t,p,k);
const SVGNS='http://www.w3.org/2000/svg';
const s=(t,p,...k)=>mk(SVGNS,t,p,k);
function seg(el,opts,initial,cb){
  el.replaceChildren();
  const btns=opts.map(([v,l])=>h('button',{onclick:()=>pick(v)},l));
  btns.forEach(b=>el.append(b));
  function pick(v){opts.forEach(([x],i)=>btns[i].classList.toggle('on',x===v));cb(v);}
  pick(initial);
  return pick;}
/* stepper: render(step, i, steps) -> Node. set(steps, 'end'|0) */
function stepper(render,opts={}){
  let steps=[],i=0,timer=null;
  const view=h('div'),info=h('span',{class:'mute'});
  const bRst=h('button',{class:'btn',onclick:()=>{stop();go(0)},title:'voltar ao início'},'⏮'),
        bPrev=h('button',{class:'btn',onclick:()=>{stop();go(i-1)},title:'passo anterior'},'◀'),
        bNext=h('button',{class:'btn pri',onclick:()=>{stop();go(i+1)},title:'próximo passo'},'▶ próximo passo'),
        bEnd=h('button',{class:'btn',onclick:()=>{stop();go(steps.length-1)},title:'ir ao fim'},'⏭'),
        bPlay=h('button',{class:'btn',onclick:()=>timer?stop():play()},'⏵ animar');
  const ctrl=h('div',{class:'ctrl'},bRst,bPrev,bNext,bEnd,bPlay,info);
  function stop(){if(timer){clearInterval(timer);timer=null;bPlay.textContent='⏵ animar';}}
  function play(){if(i>=steps.length-1)i=0;bPlay.textContent='⏸ pausar';draw();timer=setInterval(()=>{if(i>=steps.length-1)stop();else go(i+1);},opts.ms||1100);}
  function go(n){i=Math.max(0,Math.min(steps.length-1,n));draw();}
  function draw(){
    if(!steps.length){view.replaceChildren();info.textContent='';[bRst,bPrev,bNext,bEnd,bPlay].forEach(b=>b.disabled=true);return;}
    view.replaceChildren(render(steps[i],i,steps));
    info.textContent=`passo ${i+1} de ${steps.length}`;
    bPlay.disabled=false;bRst.disabled=bPrev.disabled=i===0;bNext.disabled=bEnd.disabled=i===steps.length-1;}
  return {el:h('div',{},ctrl,view),set(n,start){stop();steps=n;i=start==='end'?Math.max(0,n.length-1):(start||0);draw();},stop};}
function quiz(items){
  let right=0,done=0;
  const score=h('div',{class:'score mute'});
  const upd=()=>score.textContent=`Acertos: ${right} de ${done} respondidas (${items.length} no total)`;
  upd();
  const cards=items.map(it=>{
    const why=h('div',{class:'why',hidden:true});
    const bs=it.o.map((lab,i)=>h('button',{onclick:()=>{
      if(why.dataset.d)return;why.dataset.d=1;done++;
      const ok=i===it.a;if(ok)right++;
      bs.forEach((b,j)=>{b.disabled=true;if(j===it.a)b.classList.add('ok');});
      if(!ok)bs[i].classList.add('bad');
      why.hidden=false;why.innerHTML=(ok?'✔ ':'✘ ')+it.why;upd();}},lab));
    return h('div',{class:'q'},h('div',{html:it.q}),h('div',{class:'opts'},bs),why);});
  return h('div',{},score,cards);}

/* ---------- navegação ---------- */
function initNav(brand,first){
  const sections=[...document.querySelectorAll('main>section')];
  const nav=$('#nav');
  nav.append(h('span',{class:'brand'},brand));
  sections.forEach(sec=>nav.append(h('button',{'data-id':sec.id,onclick:()=>show(sec.id)},sec.dataset.title)));
  nav.append(h('button',{class:'theme',title:'Alternar tema claro/escuro',onclick:()=>{
    const r=document.documentElement,cur=r.dataset.theme||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');
    r.dataset.theme=cur==='dark'?'light':'dark';}},'◐ tema'));
  function show(id){
    if(!sections.some(x=>x.id===id))id=first||sections[0].id;
    sections.forEach(x=>x.classList.toggle('on',x.id===id));
    nav.querySelectorAll('button[data-id]').forEach(b=>b.classList.toggle('on',b.dataset.id===id));
    try{history.replaceState(null,'','#'+id);}catch(e){}
    window.scrollTo(0,0);}
  show(location.hash.slice(1));
  window.addEventListener('hashchange',()=>show(location.hash.slice(1)));}
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};

/* =====================================================
   Expressões: parser, AST, DAG, código de 3 endereços, tipos
   ===================================================== */
function tokenize(src){
  const toks=[],re=/\s*(\d+(?:\.\d+)?|[A-Za-z_]\w*|[-+*/()=])/y;let m,last=0;
  while((m=re.exec(src))){toks.push(m[1]);last=re.lastIndex;}
  if(src.slice(last).trim())throw new Error(`símbolo inesperado: "${src.slice(last).trim()[0]}"`);
  return toks;}
function parseStmt(src){
  const t=tokenize(src);let p=0;
  if(!t.length)throw new Error('digite uma expressão');
  const num=x=>/^\d/.test(x||''),id=x=>/^[A-Za-z_]/.test(x||'');
  function F(){const x=t[p];
    if(x==='('){p++;const e=E();if(t[p]!==')')throw new Error('falta ")"');p++;return e;}
    if(num(x)){p++;return{t:'num',v:x};}
    if(id(x)){p++;return{t:'id',name:x};}
    throw new Error(x?`não esperava "${x}"`:'expressão incompleta');}
  function T(){let l=F();while(t[p]==='*'||t[p]==='/'){const op=t[p++];l={t:'bin',op,l,r:F()};}return l;}
  function E(){let l=T();while(t[p]==='+'||t[p]==='-'){const op=t[p++];l={t:'bin',op,l,r:T()};}return l;}
  let r;
  if(id(t[0])&&t[1]==='='){const name=t[0];p=2;r={t:'asg',name,e:E()};}else r=E();
  if(p<t.length)throw new Error(`sobrou "${t[p]}"`);
  return r;}
const key=e=>e.t==='id'?'i:'+e.name:e.t==='num'?'n:'+e.v:e.t==='bin'?`(${e.op} ${key(e.l)} ${key(e.r)})`:'a:'+Math.random();
const post=e=>e.t==='bin'?[...post(e.l),...post(e.r),e.op]:e.t==='asg'?[...post(e.e),e.name,'=']:[e.t==='num'?e.v:e.name];
/* devolve {code:[...], owner:[nó que gerou cada linha]} e marca _tmp/_line/_reuse nos nós */
function genTAC(ast,dag){
  const code=[],owner=[],memo=new Map();let n=0;
  const clear=e=>{delete e._tmp;delete e._line;delete e._reuse;if(e.l){clear(e.l);clear(e.r);}if(e.e)clear(e.e);};
  clear(ast);
  const g=e=>{
    if(e.t==='id')return e.name;if(e.t==='num')return e.v;
    const k=key(e);
    if(dag&&memo.has(k)){const m=memo.get(k);e._tmp=m.t;e._line=m.line;e._reuse=true;return m.t;}
    const l=g(e.l),r=g(e.r),t='t'+(++n);
    code.push(`${t} = ${l} ${e.op} ${r}`);owner.push(e);
    e._tmp=t;e._line=code.length-1;memo.set(k,{t,line:code.length-1});return t;};
  if(ast.t==='asg'){const v=g(ast.e);code.push(`${ast.name} = ${v}`);owner.push(ast);ast._line=code.length-1;}
  else g(ast);
  return{code,owner};}
function toTree(e){
  if(e.t==='id')return{label:e.name,kids:[],ast:e};
  if(e.t==='num')return{label:e.v,kids:[],ast:e};
  if(e.t==='bin')return{label:e.op,kids:[toTree(e.l),toTree(e.r)],ast:e};
  return{label:e.name+' =',kids:[toTree(e.e)],ast:e};}
function typeTree(e,env,msgs){
  const coerce=(n,to)=>({label:to==='double'?'intToDouble':'doubleToInt',kids:[n],type:to,sub:to,cls:'coerce'});
  if(e.t==='id'){const t=env[e.name];if(!t)msgs.push(['bad',`variável não declarada: ${e.name}`]);
    return{label:e.name,kids:[],type:t||'?',sub:t||'?'};}
  if(e.t==='num'){const t=e.v.includes('.')?'double':'int';return{label:e.v,kids:[],type:t,sub:t};}
  if(e.t==='bin'){const l=typeTree(e.l,env,msgs),r=typeTree(e.r,env,msgs);let a=l,b=r,t=l.type;
    if(l.type==='?')t=r.type;
    else if(r.type!=='?'&&l.type!==r.type){t='double';
      if(l.type==='int'){a=coerce(l,'double');msgs.push(['warn',`coerção: operando esquerdo de ${e.op} (int → double)`]);}
      else{b=coerce(r,'double');msgs.push(['warn',`coerção: operando direito de ${e.op} (int → double)`]);}}
    return{label:e.op,kids:[a,b],type:t,sub:t};}
  const r=typeTree(e.e,env,msgs),t=env[e.name];let k=r;
  if(!t)msgs.push(['bad',`variável não declarada: ${e.name}`]);
  else if(r.type==='int'&&t==='double'){k=coerce(r,'double');msgs.push(['warn','coerção na atribuição (int → double)']);}
  else if(r.type==='double'&&t==='int'){k=coerce(r,'int');msgs.push(['bad','atribuir double a int perde precisão (doubleToInt)']);}
  return{label:e.name+' =',kids:[k],type:t||'?',sub:t||'?'};}
function parseEnv(src){const env={};src.split(',').forEach(p=>{const m=p.trim().match(/^(\w+)\s*:\s*(int|double)$/);if(m)env[m[1]]=m[2];});return env;}
function cloneTree(n){return{label:n.label,cls:n.cls,sub:n.sub,kids:n.kids.map(cloneTree)};}

/* ---------- desenho de árvores ---------- */
function nodeW(label){return Math.max(34,String(label).length*8.4+18);}
function treeSVG(root,o={}){
  let leaf=0,maxd=0,maxlen=1;const all=[];
  (function lay(n,d){n._d=d;maxd=Math.max(maxd,d);maxlen=Math.max(maxlen,String(n.label).length);all.push(n);
    if(!n.kids.length)n._x=leaf++;else{n.kids.forEach(k=>lay(k,d+1));n._x=(n.kids[0]._x+n.kids[n.kids.length-1]._x)/2;}})(root,0);
  const U=Math.max(o.minU||60,maxlen*8.4+30),VH=o.vh||76,W=leaf*U+16,H=maxd*VH+64;
  const X=n=>8+U/2+n._x*U,Y=n=>26+n._d*VH;
  const svg=s('svg',{viewBox:`0 0 ${W} ${H}`,width:Math.min(W,o.maxW||1000),role:'img','aria-label':'árvore'});
  all.forEach(n=>n.kids.forEach(k=>svg.append(s('line',{class:'edge',x1:X(n),y1:Y(n)+14,x2:X(k),y2:Y(k)-14}))));
  all.forEach(n=>{const w=nodeW(n.label);
    const cls=['nd',n.cls,o.cls&&o.cls(n)].filter(Boolean).join(' ');
    const g=s('g',{class:cls},s('rect',{x:X(n)-w/2,y:Y(n)-14,width:w,height:28,rx:8}),s('text',{x:X(n),y:Y(n)},String(n.label)));
    const sub=o.sub?o.sub(n):n.sub;
    if(sub)g.append(s('text',{class:'ann'+(o.annCls&&o.annCls(n)?' '+o.annCls(n):''),x:X(n),y:Y(n)+26},sub));
    svg.append(g);});
  return svg;}
function buildDag(ast){
  const map=new Map(),nodes=[];
  const mkn=e=>{const k=key(e);
    if(e.t!=='asg'&&map.has(k)){const n=map.get(k);n.parents++;return n;}
    const n={label:e.t==='bin'?e.op:e.t==='asg'?e.name+' =':(e.name||e.v),kids:[],parents:1,ast:e,lvl:0};
    if(e.t==='bin')n.kids=[mkn(e.l),mkn(e.r)];else if(e.t==='asg')n.kids=[mkn(e.e)];
    if(e.t!=='asg')map.set(k,n);nodes.push(n);return n;};
  const root=mkn(ast);root.parents=0;
  (function relax(n,l){if(l>n.lvl)n.lvl=l;n.kids.forEach(k=>relax(k,l+1));})(root,0);
  return{root,nodes};}
function dagSVG(ast,o={}){
  const {root,nodes}=buildDag(ast);
  const levels=[];const seen=new Set();
  (function dfs(n){if(seen.has(n))return;seen.add(n);(levels[n.lvl]=levels[n.lvl]||[]).push(n);n.kids.forEach(dfs);})(root);
  const maxc=Math.max(...levels.map(l=>l.length)),maxlen=Math.max(...nodes.map(n=>String(n.label).length));
  const U=Math.max(70,maxlen*8.4+34),VH=74,W=Math.max(maxc,2)*U+30,H=(levels.length-1)*VH+64;
  levels.forEach((l,li)=>l.forEach((n,i)=>{n._x=W/2+(i-(l.length-1)/2)*U;n._y=26+li*VH;}));
  const svg=s('svg',{viewBox:`0 0 ${W} ${H}`,width:Math.min(W,900),role:'img','aria-label':'DAG'});
  nodes.forEach(n=>n.kids.forEach(k=>{
    const x1=n._x,y1=n._y+14,x2=k._x,y2=k._y-14;
    if(k.lvl>n.lvl+1){const bx=Math.max(n._x,k._x)+U*0.75;svg.append(s('path',{class:'edge',d:`M${x1} ${y1} Q${bx} ${(y1+y2)/2} ${x2} ${y2}`}));}
    else svg.append(s('line',{class:'edge',x1,y1,x2,y2}));}));
  nodes.forEach(n=>{const w=nodeW(n.label);
    const shown=!o.show||o.show(n);
    const cls='nd'+(n.parents>1?' shared':'')+(o.cur&&o.cur(n)?' cur':'')+(o.dim&&o.dim(n)?' dim':'');
    const g=s('g',{class:cls},s('rect',{x:n._x-w/2,y:n._y-14,width:w,height:28,rx:8}),s('text',{x:n._x,y:n._y},String(n.label)));
    if(n.parents>1)g.append(s('text',{class:'ann',x:n._x,y:n._y+26,style:'fill:var(--warn)'},`${n.parents} pais`));
    else if(n.ast._tmp&&n.ast.t==='bin'&&shown)g.append(s('text',{class:'ann'+(o.cur&&o.cur(n)?' newann':''),x:n._x,y:n._y+26},n.ast._tmp));
    svg.append(g);});
  return{svg,shared:nodes.filter(n=>n.parents>1).length};}

/* ---------- exercícios estilo prova: enunciado → dicas em degraus → solução ---------- */
function exercise(o){
  const hints=(o.hints||[]).map(x=>h('div',{class:'hintbox',hidden:true,html:'<b>Dica '+(o.hints.indexOf(x)+1)+':</b> '+x}));
  const sol=h('div',{class:'solbox',hidden:true},h('h4',{},'Solução'),h('div',{html:o.sol}));
  let shown=0;
  const bh=h('button',{class:'btn',onclick:()=>{if(shown<hints.length){hints[shown++].hidden=false;}
    if(shown>=hints.length)bh.disabled=true;else bh.textContent=`💡 outra dica (${shown}/${hints.length})`;}},hints.length?`💡 dica (0/${hints.length})`:'sem dicas');
  if(!hints.length)bh.disabled=true;
  const bs=h('button',{class:'btn pri',onclick:()=>{sol.hidden=!sol.hidden;bs.textContent=sol.hidden?'👁 ver solução':'🙈 esconder solução';}},'👁 ver solução');
  const tools=(o.tools||[]).map(t=>h('button',{class:'btn',onclick:t.go},t.label));
  return h('details',{class:'ex'},h('summary',{},h('span',{html:o.title}),o.pts?h('span',{class:'pts'},o.pts+' pts'):null),
    h('div',{class:'exb'},h('div',{class:'stmt',html:o.stmt}),
      h('p',{class:'mute'},'Tente no papel primeiro. Só abra dica quando travar; a solução é o último recurso.'),
      h('div',{class:'ctrl'},bh,...tools,bs),hints,sol));}
const goSec=id=>{location.hash=id;};
