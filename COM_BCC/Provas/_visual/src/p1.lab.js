/* =====================================================
   LABORATÓRIO DE GRAMÁTICAS
   ===================================================== */
const LAB_PRESETS=[
  ['Q10 · S → a S b | c  (SLR)','S -> a S b | c','a c b'],
  ['Expressões (LR, com recursão à esquerda)','E -> E + T | T\nT -> T * F | F\nF -> ( E ) | id','id + id * id'],
  ['Q11 · if / else (dangling else)','C -> if B then C else C | if B then C | x\nB -> b','if b then x else x'],
  ['Expressões já prontas p/ LL(1)',"E -> T E'\nE' -> + T E' | eps\nT -> F T'\nT' -> * F T' | eps\nF -> ( E ) | id",'id + id * id'],
  ['Q9 · ambígua: E → E + E | E * E | id','E -> E + E | E * E | id','id + id * id'],
  ['Conflito LR(0) que o SLR resolve','E -> T + E | T\nT -> id','id + id'],
  ['Nem SLR(1) consegue','S -> L = R | R\nL -> * R | id\nR -> L','id = id'],
  ['Lista com recursão à esquerda','L -> L , id | id','id , id , id']];
const LAB={g:null,ff:null,lr:null,ll:null,tab:'ff',sub:'slr',mode:'lr'};
function labLoad(text,input,tab){
  $('#labG').value=text;if(input!=null)$('#labIn').value=input;
  LAB.tab=tab||'ff';labCompute();labSeg(LAB.tab);goSec('lab');}
let labSeg=()=>{};
function labCompute(){
  const err=$('#labErr');
  try{const g=parseGrammar($('#labG').value);
    LAB.g=g;LAB.ff=firstFollow(g);LAB.lr=lr0Build(g,LAB.ff);LAB.ll=llBuild(g,LAB.ff);err.textContent='';}
  catch(e){err.textContent='⚠ '+e.message;LAB.g=null;}
  labVerdict();labRender();}
function labVerdict(){
  const box=$('#labVerdict');box.replaceChildren();
  if(!LAB.g)return;
  const ll=!LAB.ll.conflicts.length&&!LAB.ll.leftRec.length,l0=!LAB.lr.lr0.conflicts.length,sl=!LAB.lr.slr.conflicts.length;
  const c=(ok,t)=>h('span',{class:'chip '+(ok?'ok':'bad')},(ok?'✔ ':'✘ ')+t);
  box.append(c(ll,'LL(1)'),c(l0,'LR(0)'),c(sl,'SLR(1)'));}
function labRender(){
  const v=$('#labView');v.replaceChildren();
  if(!LAB.g){v.append(h('p',{class:'mute'},'Corrija a gramática acima.'));return;}
  ({ff:labFF,aut:labAut,tab:labTab,ll:labLL,tr:labTr,sim:labSim}[LAB.tab])(v);}
const sym=x=>x==='$'?'$':x;
function rulesList(g,hl){
  return h('div',{class:'gl'},LAB.lr.rules.slice(0,g.rules.length).map((r,i)=>h('div',{class:'ru'+(hl===i?' cur':'')},h('i',{},i+1+'.'),ruleText(r))));}
/* ---- FIRST / FOLLOW ---- */
function labFF(v){
  const{g,ff}=LAB;
  v.append(h('div',{class:'plain'},h('b',{},'Em português claro'),
    h('span',{html:'<b>FIRST(X)</b> = com que terminais pode <i>começar</i> o que X gera. <b>FOLLOW(X)</b> = que terminais podem aparecer <i>logo depois</i> de X em alguma frase. <code>$</code> = fim da entrada. Abra "como calculei" para ver de onde veio cada elemento.'})));
  const rows=g.nts.map(n=>{
    const f=[...ff.F[n]];if(ff.nullable.has(n))f.push('ε');
    return h('tr',{},h('td',{class:'l'},h('b',{},n)),h('td',{},ff.nullable.has(n)?'sim':'não'),h('td',{class:'l'},'{ '+f.join(', ')+' }'),h('td',{class:'l'},'{ '+[...ff.Fo[n]].join(', ')+' }'));});
  v.append(h('div',{class:'row'},
    h('div',{style:'flex:2 1 380px'},h('div',{class:'tbl'},h('table',{class:'gt'},h('tr',{},h('th',{},''),h('th',{},'anula? (→ε)'),h('th',{},'FIRST'),h('th',{},'FOLLOW')),rows))),
    h('div',{},h('div',{class:'lbl'},'produções (numeradas)'),rulesList(g))));
  v.append(g.nts.map(n=>h('details',{class:'rv'},h('summary',{},`como calculei FIRST/FOLLOW de ${n}`),
    h('p',{html:'<b>FIRST('+n+')</b>: olhe o primeiro símbolo de cada produção de '+n+' ('+g.rules.filter(r=>r.l===n).map(r=>'<code>'+(r.r[0]||'ε')+'</code>').join(', ')+'). Se for não terminal, use o FIRST dele; se ele anular (ε), olhe também o próximo símbolo.'}),
    h('p',{html:'<b>FOLLOW('+n+')</b>, elemento por elemento:'}),
    h('ul',{},ff.why[n].length?ff.why[n].map(x=>h('li',{html:x})):h('li',{},'(nenhum: '+n+' nunca aparece à direita de uma produção)')))));}
/* ---- autômato LR(0) ---- */
function autLayout(lr){
  const st=lr.states,depth=new Array(st.length).fill(-1);depth[0]=0;
  for(let i=0;i<st.length;i++)Object.values(st[i].go).forEach(j=>{if(depth[j]<0)depth[j]=depth[i]+1;});
  const box=st.map(s=>{const lines=s.items.map(it=>lr.itemText(it));
    return{w:Math.max(80,Math.max(...lines.map(x=>x.length))*7.1+20),h:20+lines.length*16+8,lines};});
  const cols=[];st.forEach((_,i)=>(cols[depth[i]]=cols[depth[i]]||[]).push(i));
  const colW=cols.map(c=>Math.max(...c.map(i=>box[i].w)));
  const GAPX=96,GAPY=26,TOP=70;let x=10;const pos=[];
  cols.forEach((c,ci)=>{let y=TOP;c.forEach(i=>{pos[i]={x,y,w:box[i].w,h:box[i].h,d:ci};y+=box[i].h+GAPY;});x+=colW[ci]+GAPX;});
  const W=x,H=Math.max(...cols.map(c=>c.reduce((a,i)=>a+box[i].h+GAPY,TOP)))+10;
  return{pos,box,W,H,depth};}
function autSVG(lay,known,processed,curI,newJs){
  const lr=LAB.lr,svg=s('svg',{viewBox:`0 0 ${lay.W} ${lay.H}`,width:lay.W,role:'img','aria-label':'autômato LR(0)'});
  svg.append(s('defs',{},s('marker',{id:'am',viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,orient:'auto'},s('path',{d:'M0 0L10 5L0 10z',style:'fill:var(--mute)'})),
    s('marker',{id:'amc',viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,orient:'auto'},s('path',{d:'M0 0L10 5L0 10z',style:'fill:var(--acc)'}))));
  const P=lay.pos;
  processed.forEach(i=>Object.entries(lr.states[i].go).forEach(([x,j])=>{
    if(!known.has(j))return;const a=P[i],b=P[j],cur=i===curI;let d,lx,ly;
    if(i===j){d=`M${a.x+a.w*0.3} ${a.y} C${a.x+a.w*0.3} ${a.y-40} ${a.x+a.w*0.7} ${a.y-40} ${a.x+a.w*0.7} ${a.y-2}`;lx=a.x+a.w/2;ly=a.y-34;}
    else if(b.d>a.d){const x1=a.x+a.w,y1=a.y+a.h/2,x2=b.x,y2=b.y+Math.min(b.h/2,24),mx=(x1+x2)/2;
      d=`M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2-2} ${y2}`;lx=mx;ly=(y1+y2)/2-6;}
    else{const x1=a.x+a.w*0.5,y1=a.y,x2=b.x+b.w*0.5,y2=b.y,top=Math.min(y1,y2)-26-Math.abs(a.d-b.d)*10;
      d=`M${x1} ${y1} C${x1} ${top} ${x2} ${top} ${x2} ${y2-2}`;lx=(x1+x2)/2;ly=top+8;}
    svg.append(s('path',{class:'ge'+(cur?' cur':''),d,'marker-end':`url(#${cur?'amc':'am'})`}));
    svg.append(s('text',{class:'gl2',x:lx,y:ly,style:cur?'fill:var(--acc);font-size:14px':'fill:var(--mute)'},x));}));
  known.forEach(i=>{const p=P[i],b=lay.box[i];
    const g=s('g',{class:'stb'+(i===curI?' cur':'')+(processed.has(i)?'':' pend')+(newJs&&newJs.has(i)?' new':'')},
      s('rect',{x:p.x,y:p.y,width:p.w,height:p.h,rx:9}),s('text',{class:'hd',x:p.x+10,y:p.y+16},'I'+i));
    lr.states[i].items.forEach((it,k)=>g.append(s('text',{class:it.kernel?(it.d===lr.rules[it.r].r.length?'red':''):'add',x:p.x+10,y:p.y+34+k*16},b.lines[k])));
    svg.append(g);});
  return svg;}
function labAut(v){
  const lr=LAB.lr,lay=autLayout(lr);
  v.append(h('div',{class:'plain'},h('b',{},'Em português claro'),h('span',{html:'Cada <b>estado</b> é uma "foto" de onde o parser pode estar na gramática. O <b>•</b> marca até onde já foi lido. Se o • está antes de um não terminal, ele pode virar qualquer produção dele: isso é o <b>fecho</b> (itens em cinza). Cada seta é um <b>goto</b>: ler o símbolo e avançar o •. Estados iguais são reaproveitados. Aperte ▶ para construir um estado por vez.'})));
  const steps=lr.log.map(l=>l);
  const stp=stepper((l,i)=>{
    const known=new Set([0]),processed=new Set();
    for(let k=0;k<=i;k++){processed.add(lr.log[k].i);lr.log[k].moves.forEach(m=>known.add(m.j));}
    const newJs=new Set(l.moves.filter(m=>m.isNew).map(m=>m.j));
    const mv=l.moves.map(m=>`<li><code>goto(I${l.i}, ${m.x}) = I${m.j}</code> ${m.isNew?'<span class="chip ok">estado novo</span>':'<span class="chip warn">já existia, reaproveita</span>'}</li>`).join('');
    const red=l.reduces.map(r=>`<code>${ruleText(lr.rules[r])} •</code>`).join(', ');
    return h('div',{},h('div',{class:'svgwrap'},autSVG(lay,known,processed,l.i,newJs)),
      h('div',{class:'act',html:`<b>Processando I${l.i}.</b> `+(l.moves.length?`Símbolos logo depois do •: ${l.moves.map(m=>'<code>'+m.x+'</code>').join(', ')}. Para cada um: avance o • em todos os itens e feche.<ul>${mv}</ul>`:'Nenhum símbolo depois do •: só tem item completo.')
        +(red?`Itens completos: ${red} ⇒ viram <b>reduce</b> na tabela (e <code>S'→S•</code> vira <b>accept</b>).`:'')
        +(i===lr.log.length-1?`<br><b>Pronto:</b> ${lr.states.length} estados.`:'')}));},{ms:1700});
  v.append(stp.el);stp.set(steps);}
/* ---- tabela LR ---- */
function labTab(v){
  const{g,lr,ff}=LAB;
  const sub=h('div',{class:'seg'});v.append(h('div',{class:'ctrl'},sub));
  const area=h('div');v.append(area);
  seg(sub,[['lr0','LR(0): reduz em toda a linha'],['slr','SLR(1): reduz só em FOLLOW']],LAB.sub,k=>{LAB.sub=k;draw(k);});
  function draw(k){
    const T=lr[k],cols=[...g.T,'$'],nts=g.nts;
    const head=h('tr',{},h('th',{rowspan:2},'estado'),h('th',{colspan:cols.length},'ação'),h('th',{colspan:nts.length},'desvio (goto)'));
    const head2=h('tr',{},cols.map(c=>h('th',{},c)),nts.map(n=>h('th',{},n)));
    const body=lr.states.map((st,i)=>h('tr',{},h('th',{},i),
      cols.map(a=>{const c=T.act[i][a];return h('td',{class:!c?'empty':c.length>1?'conf':c[0][0]==='s'?'s':c[0][0]==='r'?'r':'acc'},c?c.join(' / '):'·');}),
      nts.map(n=>{const c=T.gt[i][n];return h('td',{class:c==null?'empty':''},c==null?'·':c);})));
    const conf=T.conflicts.map(c=>{
      const kind=c.v.filter(x=>x[0]==='r').length>1?'reduce/reduce':'shift/reduce';
      return `<li>Estado <b>${c.i}</b>, coluna <code>${c.a}</code>: <code>${c.v.join(' / ')}</code> (${kind})</li>`;}).join('');
    let why='';
    if(T.conflicts.length)why=k==='lr0'?'No LR(0) a redução vai em <b>todas</b> as colunas; basta ter um shift ou outro reduce no mesmo estado para dar conflito. Veja se o SLR(1) resolve (aba ao lado).'
      :'Mesmo restringindo a redução a FOLLOW, ainda há duas ações possíveis. Para gramáticas ambíguas isso é esperado. Sem ambiguidade, é preciso LALR(1)/LR(1).';
    area.replaceChildren(h('div',{class:'row'},
      h('div',{style:'flex:3 1 460px'},h('div',{class:'tbl'},h('table',{class:'gt'},head,head2,body))),
      h('div',{},h('div',{class:'lbl'},'produções (r1, r2…)'),h('div',{class:'gl'},[h('div',{class:'ru'},h('i',{},'0.'),ruleText(lr.rules[lr.ai])+'   (aumentada)'),...lr.rules.slice(0,g.rules.length).map((r,i)=>h('div',{class:'ru'},h('i',{},i+1+'.'),ruleText(r)))]),
        k==='slr'?h('div',{class:'lbl'},'FOLLOW usado'):null,
        k==='slr'?h('div',{class:'mono',html:g.nts.map(n=>`FOLLOW(${n}) = { ${[...ff.Fo[n]].join(', ')} }`).join('<br>')}):null)),
      h('div',{class:'act '+(T.conflicts.length?'bad':'good'),html:T.conflicts.length?`<b>Conflitos ⇒ não é ${k==='lr0'?'LR(0)':'SLR(1)'}:</b><ul>${conf}</ul>${why}`:`<b>Sem conflitos ⇒ a gramática é ${k==='lr0'?'LR(0)':'SLR(1)'} ✔</b>`}));}
  draw(LAB.sub);}
/* ---- tabela LL(1) ---- */
function labLL(v){
  const{g,ll,ff}=LAB,cols=[...g.T,'$'];
  const body=g.nts.map(n=>h('tr',{},h('th',{},n),cols.map(a=>{const c=ll.M[n][a];
    return h('td',{class:!c?'empty':c.length>1?'conf':'',style:'text-align:left'},c?c.map(ri=>h('div',{},ruleText(g.rules[ri]))):'·');})));
  let msg='';
  if(ll.leftRec.length)msg+=`<li><b>Recursão à esquerda</b> em ${ll.leftRec.map(x=>'<code>'+x+'</code>').join(', ')}: o parser top-down expandiria o mesmo não terminal para sempre. Vá em <b>Transformar</b>.</li>`;
  ll.conflicts.forEach(c=>msg+=`<li>Célula <b>M[${c.n}, ${c.a}]</b> tem ${c.v.length} produções: ${c.v.map(ri=>'<code>'+ruleText(g.rules[ri])+'</code>').join(' e ')}.</li>`);
  const pre=g.nts.filter(n=>{const f=g.rules.filter(r=>r.l===n&&r.r.length).map(r=>r.r[0]);return f.length!==new Set(f).size;});
  if(pre.length)msg+=`<li>Prefixo comum em ${pre.map(x=>'<code>'+x+'</code>').join(', ')} (alternativas começando igual): falta <b>fatoração</b>.</li>`;
  const ok=!ll.conflicts.length&&!ll.leftRec.length;
  v.append(h('div',{class:'plain'},h('b',{},'Em português claro'),h('span',{html:'A tabela responde: <i>"estou expandindo o não terminal <b>A</b> (linha) e o próximo token é <b>a</b> (coluna): que produção uso?"</i>. Regra de preenchimento de <code>A → α</code>: coloque nas colunas de <b>FIRST(α)</b>; se α pode virar ε, coloque também nas colunas de <b>FOLLOW(A)</b>. Duas produções na mesma célula ⇒ não é LL(1).'})));
  v.append(h('div',{class:'row'},h('div',{style:'flex:3 1 460px'},h('div',{class:'tbl'},h('table',{class:'gt'},h('tr',{},h('th',{},''),cols.map(c=>h('th',{},c))),body))),
    h('div',{},h('div',{class:'lbl'},'produções'),rulesList(g))));
  v.append(h('div',{class:'act '+(ok?'good':'bad'),html:ok?'<b>Sem conflitos ⇒ a gramática é LL(1) ✔</b>':`<b>Não é LL(1):</b><ul>${msg}</ul>`}));}
/* ---- transformar ---- */
function labTr(v){
  const t=transformGrammar(LAB.g);
  v.append(h('div',{class:'plain'},h('b',{},'Em português claro'),h('span',{html:'Para usar o parser top-down (LL) é preciso <b>arrumar</b> a gramática: tirar a recursão à esquerda (senão entra em laço infinito) e <b>fatorar</b> prefixos iguais (senão ele não sabe qual alternativa escolher olhando só 1 token).'})));
  v.append(h('div',{class:'row'},
    h('div',{},h('div',{class:'lbl'},'antes'),h('pre',{},$('#labG').value)),
    h('div',{},h('div',{class:'lbl'},'depois'),h('pre',{},t.text),h('button',{class:'btn pri',onclick:()=>{$('#labG').value=t.text;labCompute();labSeg('ll');}},'usar esta gramática e ver a tabela LL(1) →'))));
  v.append(h('div',{class:'act'},h('b',{},'O que foi feito:'),h('ul',{},t.notes.map(x=>h('li',{html:x})))));
  v.append(h('div',{class:'tip',html:'<b>Receita:</b> <code>A → A α | β</code> ⇒ <code>A → β A\'</code>, <code>A\' → α A\' | ε</code>. &nbsp; Fatoração: <code>A → x y | x z</code> ⇒ <code>A → x A\'</code>, <code>A\' → y | z</code>.'}));}
/* ---- simular ---- */
function labSim(v){
  const{g}=LAB;
  const sub=h('div',{class:'seg'});
  const inp=h('input',{type:'text',value:$('#labIn').value,'aria-label':'Entrada'});
  inp.addEventListener('input',()=>{$('#labIn').value=inp.value;run();});
  v.append(h('div',{class:'ctrl'},sub,inp,h('span',{class:'mute'},'tokens separados por espaço')));
  const area=h('div');v.append(area);
  seg(sub,[['lr','LR (SLR(1)): empilha e reduz'],['ll','LL(1): expande e confere']],LAB.mode,k=>{LAB.mode=k;run();});
  function run(){
    const toks=inp.value.trim().split(/\s+/).filter(Boolean);
    const st=LAB.mode==='lr'?simLR(toks):simLL(toks);
    const stp=stepper((s,i,all)=>h('div',{},
      h('div',{class:'row'},
        h('div',{style:'flex:1.3 1 360px'},h('div',{class:'tbl'},h('table',{class:'gt'},h('tr',{},h('th',{},'#'),h('th',{},LAB.mode==='lr'?'pilha':'pilha (topo à esquerda)'),h('th',{},'entrada'),h('th',{},'ação')),
          all.slice(0,i+1).map((r,k)=>h('tr',{class:k===i?'cur':''},h('td',{},k+1),h('td',{class:'l'},r.stack),h('td',{class:'l'},r.input),h('td',{class:'l'},r.act)))))),
        h('div',{style:'flex:1 1 300px'},h('div',{class:'lbl'},LAB.mode==='lr'?'peças já montadas (árvores na pilha)':'árvore de derivação (tracejado = ainda a expandir)'),
          h('div',{style:'display:flex;gap:8px;flex-wrap:wrap'},s.forest.map(t=>h('div',{class:'svgwrap'},treeSVG(t,{vh:56,minU:44,maxW:520,cls:n=>n.cls||''})))))),
      h('div',{class:'act '+(s.kind||''),html:s.msg})),{ms:1300});
    area.replaceChildren(stp.el);stp.set(st);}
  run();}
function dupTree(n){return{label:n.label,cls:n.cls,matched:n.matched,exp:n.exp,kids:n.kids.map(dupTree)};}
function simLR(toks){
  const{g,lr}=LAB,T=lr.slr,rows=[],tk=[...toks,'$'];
  let stack=[{st:0,node:null,sym:null}],i=0,guard=0;
  const sTxt=()=>stack.map(x=>x.sym?`${x.sym} ${x.st}`:x.st).join(' ');
  const forest=()=>stack.filter(x=>x.node).map(x=>dupTree(x.node));
  const push=(act,msg,kind)=>rows.push({stack:sTxt(),input:tk.slice(i).join(' '),act,msg,kind,forest:forest()});
  push('início','Pilha só com o estado 0. Em cada passo: olhe o <b>estado do topo</b> e o <b>próximo token</b> e consulte a tabela SLR.');
  while(guard++<300){
    const top=stack[stack.length-1].st,a=tk[i],c=T.act[top][a];
    if(!c){const exp=Object.keys(T.act[top]).join(', ');
      push('ERRO',`Estado ${top} com <code>${a}</code>: célula vazia ⇒ <b>erro sintático</b>. `+(exp?`Aqui só se esperava: <code>${exp}</code>.`:''),'bad');break;}
    const act=c[0],warn=c.length>1?' <span class="chip bad">conflito na tabela: usando a 1ª ação</span>':'';
    if(act==='acc'){push('accept','Estado de aceitação com <code>$</code>: a entrada é uma <b>frase válida</b> ✔','good');break;}
    if(act[0]==='s'){const j=+act.slice(1);stack.push({st:j,sym:a,node:{label:a,kids:[],cls:'term'}});i++;
      const nx=tk[i];
      push(act,`<b>shift</b>: empilha <code>${a}</code> e vai para o estado ${j}. Próximo token: <code>${nx}</code>.`+warn);continue;}
    const k=+act.slice(1)-1,ru=lr.rules[k],n=ru.r.length;
    const popped=stack.splice(stack.length-n,n);
    const t2=stack[stack.length-1].st,j=T.gt[t2][ru.l];
    const node={label:ru.l,kids:n?popped.map(x=>x.node):[{label:'ε',kids:[],cls:'term'}]};
    if(j==null){push('ERRO','sem desvio (goto)','bad');break;}
    stack.push({st:j,sym:ru.l,node});
    push(act,`<b>reduce</b> <code>${ruleText(ru)}</code>: desempilha ${n} símbolo(s)${n?'':' (nenhum, é ε)'}, olha o novo topo (estado ${t2}) e usa o desvio <code>goto(${t2}, ${ru.l}) = ${j}</code>.`+warn);}
  if(guard>=300)push('…','passos demais, interrompido.','bad');
  return rows;}
function simLL(toks){
  const{g,ll}=LAB,rows=[],tk=[...toks,'$'];
  const root={label:g.start,kids:[],exp:false};
  let stack=[{sym:'$'},{sym:g.start,node:root}],i=0,guard=0;
  const mark=(n,cur)=>{n.cls=n===cur?'cur':n.matched?'term':(g.nt.has(n.label)&&!n.exp?'pend':'');n.kids.forEach(k=>mark(k,cur));};
  const snap=(act,msg,kind,cur)=>{mark(root,cur);rows.push({stack:[...stack].reverse().map(x=>x.sym).join(' '),input:tk.slice(i).join(' '),act,msg,kind,forest:[dupTree(root)]});};
  snap('início',`Pilha: <code>$</code> e o símbolo inicial <code>${g.start}</code> no topo. Em cada passo olhe o topo: terminal ⇒ confere com a entrada; não terminal ⇒ consulte M[topo, token].`,'',root);
  while(guard++<300){
    const top=stack[stack.length-1],a=tk[i];
    if(top.sym==='$'){if(a==='$'){snap('accept','Pilha e entrada acabaram juntas: a frase é <b>válida</b> ✔','good');}else snap('ERRO',`Pilha vazia mas ainda sobrou <code>${a}</code> na entrada.`,'bad');break;}
    if(!g.nt.has(top.sym)){
      if(top.sym===a){stack.pop();top.node.matched=true;i++;snap('casa',`<b>casa</b>: o topo <code>${a}</code> é igual ao token. Desempilha e avança a entrada.`,'',top.node);continue;}
      snap('ERRO',`O topo é <code>${top.sym}</code> mas a entrada tem <code>${a}</code> ⇒ <b>erro sintático</b>.`,'bad',top.node);break;}
    const c=ll.M[top.sym][a];
    if(!c){const exp=Object.keys(ll.M[top.sym]).join(', ');snap('ERRO',`M[${top.sym}, ${a}] está vazia ⇒ <b>erro sintático</b>. Aqui esperava: <code>${exp||'—'}</code>.`,'bad',top.node);break;}
    const ru=g.rules[c[0]],warn=c.length>1?' <span class="chip bad">célula com conflito: usando a 1ª produção</span>':'';
    stack.pop();top.node.exp=true;
    top.node.kids=ru.r.length?ru.r.map(x=>({label:x,kids:[],exp:false})):[{label:'ε',kids:[],matched:true}];
    if(ru.r.length)[...top.node.kids].reverse().forEach(k=>stack.push({sym:k.label,node:k}));
    snap(ruleText(ru),`<b>expandir</b>: M[${top.sym}, ${a}] = <code>${ruleText(ru)}</code>. Troca o topo pelos símbolos da produção (o primeiro fica no topo).`+warn,'',top.node);}
  if(guard>=300)snap('…','passos demais (recursão à esquerda?), interrompido.','bad');
  return rows;}
(function(){
  const sel=$('#labPre');LAB_PRESETS.forEach(([n],i)=>sel.append(h('option',{value:i},n)));
  sel.onchange=()=>{const p=LAB_PRESETS[sel.value];$('#labG').value=p[1];$('#labIn').value=p[2];labCompute();};
  $('#labG').addEventListener('input',labCompute);
  labSeg=seg($('#labSeg'),[['ff','FIRST / FOLLOW'],['aut','Autômato LR(0)'],['tab','Tabela LR'],['ll','Tabela LL(1)'],['tr','Transformar'],['sim','Simular parser']],'ff',k=>{LAB.tab=k;labRender();});
  $('#labG').value=LAB_PRESETS[0][1];$('#labIn').value=LAB_PRESETS[0][2];labCompute();
})();
