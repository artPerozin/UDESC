/* =====================================================
   Motor de gramáticas: FIRST/FOLLOW, LR(0)/SLR(1), LL(1), transformações
   ===================================================== */
function parseGrammar(text){
  const rules=[],nts=[];
  text.split('\n').map(x=>x.trim()).filter(x=>x&&!x.startsWith('#')).forEach(line=>{
    const m=line.match(/^(\S+)\s*(?:->|→)\s*(.*)$/);
    if(!m)throw new Error(`linha inválida: "${line}". Use o formato  A -> a B | c  (símbolos separados por espaço; ε escreve-se eps)`);
    if(!nts.includes(m[1]))nts.push(m[1]);
    m[2].split('|').forEach(alt=>{
      let r=alt.trim().split(/\s+/).filter(Boolean);
      if(r.length===1&&['eps','ε','&','epsilon'].includes(r[0]))r=[];
      rules.push({l:m[1],r});});});
  if(!rules.length)throw new Error('escreva ao menos uma produção');
  const nt=new Set(nts),T=[];
  rules.forEach(ru=>ru.r.forEach(x=>{if(!nt.has(x)&&!T.includes(x))T.push(x);}));
  return{rules,nts,nt,T,start:nts[0]};}
const ruleText=(ru)=>`${ru.l} → ${ru.r.length?ru.r.join(' '):'ε'}`;
function firstFollow(g){
  const F={},Fo={},why={};g.nts.forEach(n=>{F[n]=new Set();Fo[n]=new Set();why[n]=[];});
  const nullable=new Set();
  let ch=true;
  while(ch){ch=false;
    g.rules.forEach(r=>{
      if(!nullable.has(r.l)&&r.r.every(x=>nullable.has(x))){nullable.add(r.l);ch=true;}
      for(const x of r.r){
        const add=g.nt.has(x)?F[x]:new Set([x]);
        add.forEach(y=>{if(!F[r.l].has(y)){F[r.l].add(y);ch=true;}});
        if(!(g.nt.has(x)&&nullable.has(x)))break;}});}
  const firstSeq=seq=>{const out=new Set();let nul=true;
    for(const x of seq){const add=g.nt.has(x)?F[x]:new Set([x]);add.forEach(y=>out.add(y));
      if(!(g.nt.has(x)&&nullable.has(x))){nul=false;break;}}
    return{set:out,nul};};
  const note=(n,txt)=>{if(!why[n].includes(txt))why[n].push(txt);};
  Fo[g.start].add('$');note(g.start,'<code>$</code>: é o símbolo inicial');
  ch=true;
  while(ch){ch=false;
    g.rules.forEach(r=>{
      r.r.forEach((x,i)=>{if(!g.nt.has(x))return;
        const rest=r.r.slice(i+1),fs=firstSeq(rest);
        fs.set.forEach(y=>{if(!Fo[x].has(y)){Fo[x].add(y);ch=true;}
          note(x,`<code>${y}</code>: vem logo depois de <code>${x}</code> em <code>${ruleText(r)}</code>`);});
        if(fs.nul){Fo[r.l].forEach(y=>{if(!Fo[x].has(y)){Fo[x].add(y);ch=true;}});
          if(x!==r.l)note(x,`herda <b>FOLLOW(${r.l})</b>: em <code>${ruleText(r)}</code> o que vem depois de <code>${x}</code> pode sumir (ε), então ${x} fica no fim de ${r.l}`);}});});}
  return{F,Fo,nullable,firstSeq,why};}
function lr0Build(g,ff){
  let aug=g.start+"'";while(g.nt.has(aug))aug+="'";
  const rules=[...g.rules,{l:aug,r:[g.start]}],ai=rules.length-1;
  const key=it=>it.r+'.'+it.d;
  const closure=items=>{const out=items.map(x=>({...x,kernel:true}));const seen=new Set(out.map(key));
    for(let i=0;i<out.length;i++){const sym=rules[out[i].r].r[out[i].d];
      if(sym&&g.nt.has(sym))rules.forEach((ru,ri)=>{if(ru.l===sym&&!seen.has(ri+'.0')){seen.add(ri+'.0');out.push({r:ri,d:0,kernel:false});}});}
    return out;};
  const states=[{items:closure([{r:ai,d:0}]),go:{}}],log=[];
  const sig=items=>items.filter(x=>x.kernel).map(key).sort().join('|');
  const idx=new Map([[sig(states[0].items),0]]);
  for(let i=0;i<states.length;i++){
    const st=states[i],syms=[];
    st.items.forEach(it=>{const x=rules[it.r].r[it.d];if(x&&!syms.includes(x))syms.push(x);});
    const moves=[];
    syms.forEach(x=>{
      const moved=st.items.filter(it=>rules[it.r].r[it.d]===x).map(it=>({r:it.r,d:it.d+1}));
      const items=closure(moved),k=sig(items);let j=idx.get(k),isNew=false;
      if(j==null){j=states.length;idx.set(k,j);states.push({items,go:{}});isNew=true;}
      st.go[x]=j;moves.push({x,j,isNew});});
    log.push({i,moves,reduces:st.items.filter(it=>it.d===rules[it.r].r.length).map(it=>it.r)});}
  /* tabelas */
  const mk=(slr)=>{
    const act=states.map(()=>({})),gt=states.map(()=>({}));
    const put=(i,a,v)=>{(act[i][a]=act[i][a]||[]);if(!act[i][a].includes(v))act[i][a].push(v);};
    states.forEach((st,i)=>{
      Object.entries(st.go).forEach(([x,j])=>{if(g.nt.has(x))gt[i][x]=j;else put(i,x,'s'+j);});
      st.items.forEach(it=>{if(it.d!==rules[it.r].r.length)return;
        if(it.r===ai){put(i,'$','acc');return;}
        const cols=slr?[...ff.Fo[rules[it.r].l]]:[...g.T,'$'];
        cols.forEach(a=>put(i,a,'r'+(it.r+1)));});});
    const conflicts=[];
    act.forEach((row,i)=>Object.entries(row).forEach(([a,v])=>{if(v.length>1)conflicts.push({i,a,v});}));
    return{act,gt,conflicts};};
  return{states,rules,aug,ai,log,lr0:mk(false),slr:mk(true),itemText:it=>{
    const ru=rules[it.r];return `${ru.l} → ${[...ru.r.slice(0,it.d),'•',...ru.r.slice(it.d)].join(' ')}`.replace(/ → •$/,' → •').replace('→  •','→ •');}};}
function llBuild(g,ff){
  const M={};g.nts.forEach(n=>M[n]={});
  g.rules.forEach((ru,ri)=>{const fs=ff.firstSeq(ru.r);
    const cols=[...fs.set];if(fs.nul)ff.Fo[ru.l].forEach(a=>cols.push(a));
    cols.forEach(a=>{(M[ru.l][a]=M[ru.l][a]||[]);if(!M[ru.l][a].includes(ri))M[ru.l][a].push(ri);});});
  const conflicts=[];g.nts.forEach(n=>Object.entries(M[n]).forEach(([a,v])=>{if(v.length>1)conflicts.push({n,a,v});}));
  /* recursão à esquerda (imediata ou indireta, simples) */
  const leftRec=[];
  g.nts.forEach(n=>{const seen=new Set(),q=[n];let found=false;
    while(q.length&&!found){const x=q.pop();g.rules.filter(r=>r.l===x).forEach(r=>{
      let i=0;while(i<r.r.length){const y=r.r[i];
        if(y===n){found=true;}
        else if(g.nt.has(y)&&!seen.has(y)){seen.add(y);q.push(y);}
        if(g.nt.has(y)&&ff.nullable.has(y))i++;else break;}});}
    if(found)leftRec.push(n);});
  return{M,conflicts,leftRec};}
/* transformações: devolve {text, notes} */
function transformGrammar(g){
  const notes=[];let rules=g.rules.map(r=>({l:r.l,r:[...r.r]}));let nts=[...g.nts];
  const fresh=n=>{let m=n+"'";while(nts.includes(m))m+="'";nts.push(m);return m;};
  /* 1) recursão à esquerda imediata */
  const out=[];
  nts.slice().forEach(n=>{
    const mine=rules.filter(r=>r.l===n),rec=mine.filter(r=>r.r[0]===n),non=mine.filter(r=>r.r[0]!==n);
    if(!rec.length){out.push(...mine);return;}
    if(!non.length){out.push(...mine);notes.push(`<code>${n}</code> só tem produções recursivas: não dá para eliminar.`);return;}
    const np=fresh(n);
    notes.push(`<b>Recursão à esquerda em ${n}</b>: <code>${n} → ${n} α | β</code> vira <code>${n} → β ${np}</code> e <code>${np} → α ${np} | ε</code>.`);
    non.forEach(r=>out.push({l:n,r:[...r.r,np]}));
    rec.forEach(r=>out.push({l:np,r:[...r.r.slice(1),np]}));out.push({l:np,r:[]});});
  rules=out;
  /* 2) fatoração à esquerda (repete até estabilizar) */
  let again=true,guard=0;
  while(again&&guard++<20){again=false;const nr=[];
    const order=[...new Set(rules.map(r=>r.l))];
    order.forEach(n=>{
      const mine=rules.filter(r=>r.l===n),groups=new Map();
      mine.forEach(r=>{const k=r.r.length?r.r[0]:'';(groups.get(k)||groups.set(k,[]).get(k)).push(r);});
      let handled=false;
      mine.forEach(r=>{
        const k=r.r.length?r.r[0]:'',gr=groups.get(k);
        if(k===''||gr.length<2){nr.push(r);return;}
        if(gr.done)return;gr.done=true;
        let pre=gr[0].r.slice(0,1);
        for(let i=1;;i++){const x=gr[0].r[i];if(x!==undefined&&gr.every(q=>q.r[i]===x))pre.push(x);else break;}
        const np=fresh(n);
        notes.push(`<b>Fatoração em ${n}</b>: o prefixo <code>${pre.join(' ')}</code> aparece em ${gr.length} alternativas. Fica <code>${n} → ${pre.join(' ')} ${np}</code> e <code>${np}</code> guarda o que vem depois.`);
        nr.push({l:n,r:[...pre,np]});
        gr.forEach(q=>nr.push({l:np,r:q.r.slice(pre.length)}));
        again=true;handled=true;});
    });
    rules=nr;
    /* reordena: pais antes dos novos nomes */
  }
  const names=[];rules.forEach(r=>{if(!names.includes(r.l))names.push(r.l);});
  const text=names.map(n=>n+' -> '+rules.filter(r=>r.l===n).map(r=>r.r.length?r.r.join(' '):'eps').join(' | ')).join('\n');
  if(!notes.length)notes.push('Nada a fazer: a gramática não tem recursão à esquerda imediata nem prefixos comuns.');
  return{text,notes};}
