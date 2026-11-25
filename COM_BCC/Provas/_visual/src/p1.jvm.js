/* =====================================================
   JVM / JASMIN: gerador + simulador
   ===================================================== */
const JVM_PRESETS=[
  ['Q7 · r = (a + b) * 2 - c','r = (a + b) * 2 - c;','a b c r','a=1, b=2, c=3'],
  ['println((a + 10) * 2 + c)','println((a + 10) * 2 + c);','a b c','a=2, c=5, b=0'],
  ['if com && (curto-circuito)','if (a > 0 && b > 0) println(a + b); else println(0);','a b c','a=2, b=3'],
  ['if com ||','if (a > 0 || b > 0) println(1); else println(2);','a b c','a=0, b=3'],
  ['if com negação','if (!(a == b)) println(a - b);','a b c','a=7, b=3'],
  ['while','while (a < 5) { println(a); a = a + 2; }','a b c','a=0']];
function jvmGen(prog,slotNames){
  const code=[],names=[...slotNames];let lab=0;
  const slot=n=>{let i=names.indexOf(n);if(i<0){names.push(n);i=names.length-1;}return i+1;};
  const E=(op,x,cm)=>code.push({op,x,cm}),LB=l=>code.push({label:l}),NL=()=>'L'+(++lab);
  const CMP={'<':'lt','>':'gt','<=':'le','>=':'ge','==':'eq','!=':'ne'},INV={lt:'ge',ge:'lt',gt:'le',le:'gt',eq:'ne',ne:'eq'};
  const ARI={'+':'iadd','-':'isub','*':'imul','/':'idiv','%':'irem'};
  function expr(e){
    if(e.t==='num'){const v=+e.v;
      if(v>=-1&&v<=5)E(v<0?'iconst_m1':'iconst_'+v,null,String(v));
      else if(v<=127)E('bipush',v);else if(v<=32767)E('sipush',v);else E('ldc',v);}
    else if(e.t==='id')E('iload',slot(e.name),e.name);
    else{expr(e.l);expr(e.r);E(ARI[e.op]);}}
  function jump(c,target,ifTrue){
    if(c.t==='rel'){let cmp=CMP[c.op];if(!ifTrue)cmp=INV[cmp];
      expr(c.l);
      if(c.r.t==='num'&&c.r.v==='0')E('if'+cmp,target);else{expr(c.r);E('if_icmp'+cmp,target);}}
    else if(c.t==='not')jump(c.c,target,!ifTrue);
    else if(c.t==='and'){
      if(!ifTrue){jump(c.l,target,false);jump(c.r,target,false);}
      else{const skip=NL();jump(c.l,skip,false);jump(c.r,target,true);LB(skip);}}
    else{ // or
      if(ifTrue){jump(c.l,target,true);jump(c.r,target,true);}
      else{const skip=NL();jump(c.l,skip,true);jump(c.r,target,false);LB(skip);}}}
  function stmt(s){
    if(s.t==='block')s.list.forEach(stmt);
    else if(s.t==='asg'){expr(s.e);E('istore',slot(s.name),s.name);}
    else if(s.t==='print'){E('getstatic');expr(s.e);E('println');}
    else if(s.t==='if'){const le=NL(),lend=s.b?NL():null;jump(s.c,le,false);stmt(s.a);
      if(s.b){E('goto',lend);LB(le);stmt(s.b);LB(lend);}else LB(le);}
    else{const lt=NL(),lx=NL();LB(lt);jump(s.c,lx,false);stmt(s.body);E('goto',lt);LB(lx);}}
  stmt(prog);E('return');
  /* renomeia rótulos pela ordem em que aparecem definidos */
  const ren={};let k=0;code.forEach(i=>{if(i.label&&!ren[i.label])ren[i.label]='L'+(++k);});
  code.forEach(i=>{if(i.label)i.label=ren[i.label];else if(/^(if|goto)/.test(i.op))i.x=ren[i.x];});
  /* profundidade da pilha */
  const D={iload:1,iconst:1,bipush:1,sipush:1,ldc:1,getstatic:1,istore:-1,iadd:-1,isub:-1,imul:-1,idiv:-1,irem:-1,println:-2,goto:0,return:0};
  let d=0,mx=0;
  code.forEach(i=>{if(i.label){i.d=d;return;}
    const o=i.op;let dl=o.startsWith('iconst')?1:o.startsWith('if_icmp')?-2:o.startsWith('if')?-1:D[o]??0;
    d+=dl;i.d=d;mx=Math.max(mx,d);if(o==='goto')d=0;});
  return{code,names,maxStack:mx,locals:names.length+1};}
function jvmText(i){
  if(i.label)return i.label+':';
  const o=i.op;
  if(o==='iload'||o==='istore')return i.x<=3?`${o}_${i.x}`:`${o} ${i.x}`;
  if(o==='getstatic')return 'getstatic java/lang/System/out Ljava/io/PrintStream;';
  if(o==='println')return 'invokevirtual java/io/PrintStream/println(I)V';
  if(i.x!=null)return `${o} ${i.x}`;return o;}
function jvmRun(g,init){
  const L=[];L[0]='args';g.names.forEach((n,k)=>L[k+1]=init[n]??0);
  const lbl={};g.code.forEach((i,k)=>{if(i.label)lbl[i.label]=k;});
  const st=[],out=[],steps=[],written=new Set();let pc=0,n=0;
  const snap=(k,msg,kind)=>steps.push({k,stack:[...st],L:[...L],out:[...out],w:new Set(written),msg,kind});
  snap(-1,'Bandeja (pilha de operandos) vazia, variáveis com os valores iniciais. Aperte ▶: executa a instrução seguinte.');
  const names=['args',...g.names];
  while(pc<g.code.length&&n++<500){
    const i=g.code[pc];if(i.label){pc++;continue;}
    const o=i.op;let msg,next=pc+1;written.clear();
    if(o==='iload'){st.push(L[i.x]);msg=`empilha o valor de <code>${names[i.x]}</code> (slot ${i.x}) = <b>${L[i.x]}</b>.`;}
    else if(o.startsWith('iconst')||o==='bipush'||o==='sipush'||o==='ldc'){const v=o==='iconst_m1'?-1:o.startsWith('iconst')?+o.slice(7):+i.x;st.push(v);msg=`empilha a constante <b>${v}</b>.`;}
    else if(o==='istore'){const v=st.pop();L[i.x]=v;written.add(i.x);msg=`tira o topo (<b>${v}</b>) e guarda em <code>${names[i.x]}</code> (slot ${i.x}).`;}
    else if(ARI_OPS[o]){const b=st.pop(),a=st.pop();
      if(o==='idiv'&&b===0){snap(pc,'<b>ArithmeticException: / by zero</b> (erro de execução).','bad');return steps;}
      const v=ARI_OPS[o](a,b);st.push(v);msg=`tira ${b} e ${a}, calcula <code>${a} ${ARI_SYM[o]} ${b} = ${v}</code> e empilha.`;}
    else if(o==='getstatic'){st.push('out');msg='empilha a referência a <code>System.out</code>. Ela vai <b>antes</b> do argumento.';}
    else if(o==='println'){const v=st.pop();st.pop();out.push(String(v));msg=`tira o argumento (<b>${v}</b>) e o <code>System.out</code> e imprime.`;}
    else if(o==='goto'){next=lbl[i.x];msg=`desvio incondicional para <code>${i.x}</code>.`;}
    else if(o==='return'){msg='fim do método.';next=g.code.length;}
    else{const cmp=o.replace('if_icmp','').replace('if','');let a,b;
      if(o.startsWith('if_icmp')){b=st.pop();a=st.pop();}else{a=st.pop();b=0;}
      const t={lt:a<b,ge:a>=b,gt:a>b,le:a<=b,eq:a===b,ne:a!==b}[cmp],sym={lt:'<',ge:'>=',gt:'>',le:'<=',eq:'==',ne:'!='}[cmp];
      if(t)next=lbl[i.x];
      msg=`tira ${o.startsWith('if_icmp')?`${b} e ${a}`:a} e testa <code>${a} ${sym} ${b}</code>: <b>${t?'verdadeiro ⇒ PULA para '+i.x:'falso ⇒ segue para a próxima'}</b>.`;}
    snap(pc,`<code>${jvmText(i)}</code>: ${msg}`,o==='return'?'good':'');
    pc=next;}
  if(n>=500)steps.push({...steps[steps.length-1],msg:'Muitos passos: execução interrompida (laço longo).',kind:'bad'});
  return steps;}
const ARI_OPS={iadd:(a,b)=>a+b,isub:(a,b)=>a-b,imul:(a,b)=>a*b,idiv:(a,b)=>Math.trunc(a/b),irem:(a,b)=>a%b},ARI_SYM={iadd:'+',isub:'-',imul:'*',idiv:'/',irem:'%'};
(function(){
  const src=$('#jvSrc'),slots=$('#jvSlots'),vals=$('#jvVals'),W=$('#jvW'),sel=$('#jvPre');
  JVM_PRESETS.forEach(([n],i)=>sel.append(h('option',{value:i},n)));
  sel.onchange=()=>{const p=JVM_PRESETS[sel.value];src.value=p[1];slots.value=p[2];vals.value=p[3];run();};
  function run(){
    let prog;try{prog=langParse(src.value);}catch(e){W.replaceChildren(h('div',{class:'err'},'⚠ '+e.message));return;}
    const names=slots.value.trim().split(/[\s,]+/).filter(Boolean);
    const g=jvmGen(prog,names);
    const init={};vals.value.split(/[,\s]+/).forEach(p=>{const m=p.match(/^(\w+)=(-?\d+)$/);if(m)init[m[1]]=+m[2];});
    const steps=jvmRun(g,init);
    const full=['.class public Main','.super java/lang/Object','','.method public static main([Ljava/lang/String;)V',`    .limit stack ${Math.max(g.maxStack,1)}`,`    .limit locals ${g.locals}`,...g.code.map(i=>i.label?i.label+':':'    '+jvmText(i)),'.end method'].join('\n');
    const stp=stepper(st=>{
      const lst=h('div',{class:'code'},g.code.map((i,k)=>i.label?h('div',{class:'cl',style:'padding-top:1px;padding-bottom:1px'},h('span',{class:'tx',style:'color:var(--warn);font-weight:700'},i.label+':'))
        :h('div',{class:'cl'+(k===st.k?' hl':'')},h('span',{class:'tx'},jvmText(i),i.cm?h('span',{class:'mute'},'   ; '+i.cm):null),h('span',{class:'mini',title:'profundidade da pilha depois desta instrução'},'pilha '+i.d))));
      return h('div',{},h('div',{class:'row'},
        h('div',{style:'flex:1.4 1 360px'},h('div',{class:'lbl'},'código gerado (a linha marcada acabou de executar) · o selo mostra a profundidade da pilha'),lst),
        h('div',{style:'flex:1 1 240px'},h('div',{class:'lbl'},'pilha de operandos (topo em cima)'),
          h('div',{class:'opstack',style:'flex-direction:column-reverse'},st.stack.map(v=>h('div',{},String(v)))),
          h('div',{class:'lbl'},'variáveis locais (slot)'),
          h('div',{class:'locals'},st.L.map((v,k)=>h('div',{class:st.w.has(k)?'w':''},h('small',{},k+' '+(k?['',...g.names][k]:'args')),k?String(v):'—'))),
          h('div',{class:'lbl'},'saída'),h('div',{class:'out'},st.out.join('\n')||' ')),
        ),h('div',{class:'act '+(st.kind||''),html:st.msg}));},{ms:900});
    W.replaceChildren(
      h('div',{class:'ctrl'},h('span',{class:'chip'},'.limit stack '+Math.max(g.maxStack,1)),h('span',{class:'chip'},'.limit locals '+g.locals),
        h('span',{class:'mute',html:'slots: <code>args=0</code> '+g.names.map((n,i)=>`<code>${n}=${i+1}</code>`).join(' ')})),
      stp.el,
      h('details',{class:'rv'},h('summary',{},'ver o arquivo Jasmin completo (.j)'),h('pre',{},full)));
    stp.set(steps);}
  [src,slots,vals].forEach(x=>x.addEventListener('input',run));run();
})();
function jvmLoad(i){const p=JVM_PRESETS[i];$('#jvSrc').value=p[1];$('#jvSlots').value=p[2];$('#jvVals').value=p[3];$('#jvPre').value=i;$('#jvSrc').dispatchEvent(new Event('input'));goSec('jvm');}
