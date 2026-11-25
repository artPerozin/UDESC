/* =====================================================
   COMANDOS EM 3 ENDEREÇOS (if / if-else / while)  — Q5
   ===================================================== */
const TAC_ROLE={teste:['var(--c1)','teste'],saida:['var(--c3)','desvio de saída'],corpo:['var(--c4)','corpo'],volta:['var(--c2)','volta ao teste'],then:['var(--c4)','then'],else:['var(--c5)','else / falso'],pula:['var(--c6)','pula o else']};
function tacStmts(prog,o){
  const code=[];let nl=0,nt=0;
  const L=()=>'#L'+(++nl),T=()=>'t'+(++nt);
  const P=(text,role)=>code.push({text,role}),LB=l=>code.push({label:l});
  const INV={'<':'>=','>=':'<','>':'<=','<=':'>','==':'!=','!=':'=='};
  function ex(e,role){if(e.t==='num')return e.v;if(e.t==='id')return e.name;const l=ex(e.l,role),r=ex(e.r,role),t=T();P(`${t} = ${l} ${e.op} ${r}`,role);return t;}
  function branch(c,lt,lf,r1,r2){
    if(c.t==='rel'){const l=ex(c.l),r=ex(c.r);P(`if ${l} ${c.op} ${r} goto ${lt}`,r1);P(`goto ${lf}`,r2);}
    else if(c.t==='not')branch(c.c,lf,lt,r1,r2);
    else if(c.t==='and'){const m=L();branch(c.l,m,lf,r1,r2);LB(m);branch(c.r,lt,lf,r1,r2);}
    else{const m=L();branch(c.l,lt,m,r1,r2);LB(m);branch(c.r,lt,lf,r1,r2);}}
  function jf(c,target,ifTrue,r1){
    if(c.t==='rel'){const l=ex(c.l),r=ex(c.r);P(`if ${l} ${ifTrue?c.op:INV[c.op]} ${r} goto ${target}`,r1);}
    else if(c.t==='not')jf(c.c,target,!ifTrue,r1);
    else if(c.t==='and'){if(!ifTrue){jf(c.l,target,false,r1);jf(c.r,target,false,r1);}else{const s=L();jf(c.l,s,false,r1);jf(c.r,target,true,r1);LB(s);}}
    else{if(ifTrue){jf(c.l,target,true,r1);jf(c.r,target,true,r1);}else{const s=L();jf(c.l,s,true,r1);jf(c.r,target,false,r1);LB(s);}}}
  function stmt(s,role){
    if(s.t==='block')s.list.forEach(x=>stmt(x,role));
    else if(s.t==='asg'){
      if(!o.sl&&s.e.t==='bin'){const l=ex(s.e.l,role),r=ex(s.e.r,role);P(`${s.name} = ${l} ${s.e.op} ${r}`,role);}
      else{const a=ex(s.e,role);P(`${s.name} = ${a}`,role);}}
    else if(s.t==='print'){const a=ex(s.e,role);P(`print ${a}`,role);}
    else if(s.t==='if'){
      if(o.ifTwo){const lt=L(),lf=s.b?L():null,le=L();
        branch(s.c,lt,s.b?lf:le,'teste','else');LB(lt);stmt(s.a,'then');
        if(s.b){P(`goto ${le}`,'pula');LB(lf);stmt(s.b,'else');}LB(le);}
      else{const lf=L(),le=s.b?L():null;jf(s.c,lf,false,'teste');stmt(s.a,'then');
        if(s.b){P(`goto ${le}`,'pula');LB(lf);stmt(s.b,'else');LB(le);}else LB(lf);}}
    else{
      if(o.whTwo){const lt=L(),lb=L(),lx=L();LB(lt);branch(s.c,lb,lx,'teste','saida');LB(lb);stmt(s.body,'corpo');P(`goto ${lt}`,'volta');LB(lx);}
      else{const lt=L(),lx=L();LB(lt);jf(s.c,lx,false,'teste');stmt(s.body,'corpo');P(`goto ${lt}`,'volta');LB(lx);}}}
  stmt(prog);
  const ren={};let k=0;code.forEach(i=>{if(i.label&&!ren[i.label])ren[i.label]='L'+(++k);});
  const rows=[];let pend=[];
  code.forEach(i=>{if(i.label){pend.push(ren[i.label]);return;}
    rows.push({labs:pend,text:i.text.replace(/#L\d+/g,m=>ren[m]),role:i.role});pend=[];});
  if(pend.length)rows.push({labs:pend,text:'',role:null});
  return rows;}
(function(){
  const DEF='s = 0;\ni = 1;\nwhile (i <= n) {\n    if (i < 5) s = s + i; else s = s - i;\n    i = i + 1;\n}';
  const src=$('#stSrc');src.value=DEF;
  const opt={whTwo:false,ifTwo:true};
  seg($('#stW'),[['inv','teste invertido (1 desvio)'],['two','dois desvios']],'inv',k=>{opt.whTwo=k==='two';run();});
  seg($('#stI'),[['two','dois desvios'],['inv','teste invertido']],'two',k=>{opt.ifTwo=k==='two';run();});
  function run(){
    let p;try{p=langParse(src.value);$('#stErr').textContent='';}catch(e){$('#stErr').textContent='⚠ '+e.message;return;}
    const rows=tacStmts(p,{...opt,sl:$('#stSl').checked}),used=new Set();
    rows.forEach(r=>{if(r.role)used.add(r.role);});
    $('#stOut').replaceChildren(h('div',{class:'lst'},rows.map(r=>h('div',{class:'ln enter'},h('span',{class:'n',style:'width:5.5em'},r.labs.map(x=>x+':').join(' ')),r.text||'',
      r.role&&TAC_ROLE[r.role]?h('span',{class:'role',style:`background:${TAC_ROLE[r.role][0]}`},TAC_ROLE[r.role][1]):null))),
      h('p',{class:'mute'},'Os rótulos são numerados na ordem em que aparecem. Cada cor mostra o papel da linha.'));}
  src.addEventListener('input',run);$('#stSl').addEventListener('change',run);run();
})();
function stLoad(text){$('#stSrc').value=text;$('#stSrc').dispatchEvent(new Event('input'));goSec('arvores');}

/* =====================================================
   DECLARAÇÕES: o tipo viaja de trás para a frente
   ===================================================== */
(function(){
  function plan(src){
    const m=src.match(/^\s*([\w\s,]+?)\s*:\s*(\w+)\s*$/);
    if(!m)throw new Error('use o formato  a, b, c : integer');
    const ids=m[1].split(',').map(x=>x.trim());
    if(ids.some(x=>!/^[A-Za-z_]\w*$/.test(x)))throw new Error('nomes de variáveis inválidos (letras, dígitos e _)');
    const ty=m[2];if(!['integer','string'].includes(ty))throw new Error('tipos conhecidos: integer ou string');
    const n=ids.length,chain=[`D → var S`,`S → ${ids[0]} L`];
    for(let k=1;k<n;k++)chain.push(`L${k>1?k-1:''} → , ${ids[k]} L${k}`);
    chain.push(`L${n>1?n-1:''} → : T`,`T → ${ty}`);
    const steps=[{cur:-1,sym:{},msg:`A derivação <b>desce</b> da esquerda para a direita: o tipo (<code>${ty}</code>) só aparece no <b>final</b>. Mas os ids vieram <i>antes</i>. Os atributos precisam voltar. Aperte ▶.`}];
    const sym={};ids.forEach(i=>sym[i]=null);
    const cp=()=>({...sym});
    steps.push({cur:chain.length-1,sym:cp(),msg:`<code>T → ${ty}</code> &nbsp; <code>{ T.tipo = ${ty} }</code>: o tipo nasce aqui.`});
    steps.push({cur:chain.length-2,sym:cp(),msg:`<code>L → : T</code> &nbsp; <code>{ L.tipo = T.tipo }</code>: o tipo sobe para <code>L</code>.`});
    for(let k=n-1;k>=1;k--){sym[ids[k]]=ty;
      steps.push({cur:k+1,sym:cp(),hi:ids[k],msg:`<code>L → , ${ids[k]} L1</code> &nbsp; <code>{ atribuirTipo(${ids[k]}, ${ty}); L.tipo = L1.tipo }</code>: <b>${ids[k]}</b> entra na tabela de símbolos com o tipo que veio de trás, e repassa o tipo para cima.`});}
    sym[ids[0]]=ty;
    steps.push({cur:1,sym:cp(),hi:ids[0],msg:`<code>S → ${ids[0]} L</code> &nbsp; <code>{ atribuirTipo(${ids[0]}, L.tipo) }</code>: o primeiro id também recebe o tipo. <b>Todos</b> os ids têm o tipo certo ✔`,end:true});
    return{chain,steps};}
  const W=$('#declW'),inp=$('#declIn');
  function run(){
    let p;try{p=plan(inp.value);$('#declErr').textContent='';}catch(e){$('#declErr').textContent='⚠ '+e.message;W.replaceChildren();return;}
    const stp=stepper(st=>h('div',{class:'row'},
      h('div',{},h('div',{class:'lbl'},'derivação (a linha marcada é a regra sendo reduzida agora)'),
        h('div',{class:'lst'},p.chain.map((r,i)=>h('div',{class:'ln'+(i===st.cur?' hl enter':'')},h('span',{class:'n'},i+1),r)))),
      h('div',{},h('div',{class:'lbl'},'tabela de símbolos'),
        h('div',{class:'tbl'},h('table',{class:'gt'},h('tr',{},h('th',{},'nome'),h('th',{},'tipo')),
          Object.entries(st.sym).map(([k,v])=>h('tr',{class:k===st.hi?'cur':''},h('td',{},k),h('td',{class:v?'s':'empty'},v||'?'))))),
        h('div',{class:'act '+(st.end?'good':''),html:st.msg}))),{ms:1700});
    W.replaceChildren(stp.el);stp.set(p.steps);}
  inp.addEventListener('input',run);run();
})();

/* =====================================================
   VERIFICADOR DE TIPOS (Q7)
   ===================================================== */
function tcParseEnv(src){const env={};src.split(',').forEach(p=>{const m=p.trim().match(/^(\w+)\s*:\s*(int|double|string)$/);if(m)env[m[1]]=m[2];});return env;}
function tcTree(e,env,msgs){
  const co=(n,to)=>({label:to==='double'?'intToDouble':'doubleToInt',kids:[n],type:to,sub:to,cls:'coerce'});
  if(e.t==='id'){const t=env[e.name];if(!t)msgs.push(['bad',`<code>${e.name}</code> não foi declarada.`]);return{label:e.name,kids:[],type:t||'?',sub:t||'?'};}
  if(e.t==='num'){const t=e.v.includes('.')?'double':'int';return{label:e.v,kids:[],type:t,sub:t};}
  if(e.t==='bin'){const l=tcTree(e.l,env,msgs),r=tcTree(e.r,env,msgs);
    if(l.type==='string'||r.type==='string'){msgs.push(['bad',`<code>${e.op}</code> entre <b>${l.type}</b> e <b>${r.type}</b>: string só combina com string, e só em atribuição/comparação.`]);return{label:e.op,kids:[l,r],type:'?',sub:'erro',cls:'dead'};}
    if(l.type==='?'||r.type==='?')return{label:e.op,kids:[l,r],type:'?',sub:'?'};
    let a=l,b=r,t=l.type;
    if(l.type!==r.type){t='double';
      if(l.type==='int'){a=co(l,'double');msgs.push(['conv',`operando esquerdo de <code>${e.op}</code>: <b>int → double</b>.`]);}
      else{b=co(r,'double');msgs.push(['conv',`operando direito de <code>${e.op}</code>: <b>int → double</b>.`]);}}
    return{label:e.op,kids:[a,b],type:t,sub:t};}
  const r=tcTree(e.e,env,msgs),t=env[e.name];let k=r;
  if(!t)msgs.push(['bad',`<code>${e.name}</code> não foi declarada.`]);
  else if(r.type==='?'){}
  else if(t==='string'&&r.type!=='string')msgs.push(['bad',`atribuir <b>${r.type}</b> a uma <b>string</b>.`]);
  else if(t!=='string'&&r.type==='string')msgs.push(['bad',`atribuir <b>string</b> a <b>${t}</b>.`]);
  else if(t==='double'&&r.type==='int'){k=co(r,'double');msgs.push(['conv','atribuição: <b>int → double</b> (converte sem problema).']);}
  else if(t==='int'&&r.type==='double'){k=co(r,'int');msgs.push(['adv','atribuição: <b>double → int</b> converte, mas <b>perde informação</b> (advertência).']);}
  return{label:e.name+' =',kids:[k],type:t||'?',sub:t||'?'};}
(function(){
  const inp=$('#tcIn'),dec=$('#tcDecl'),W=$('#tcW');
  function run(){
    let ast;try{ast=parseStmt(inp.value);}catch(e){W.replaceChildren(h('div',{class:'err'},'⚠ '+e.message));return;}
    const env=tcParseEnv(dec.value),ms=[],t=tcTree(ast,env,ms);
    const has=k=>ms.some(m=>m[0]===k);
    const v=has('bad')?['bad','ERRO']:has('adv')?['warn','ADVERTÊNCIA']:has('conv')?['warn','OK com conversão']:['ok','OK'];
    W.replaceChildren(h('div',{class:'ctrl'},h('span',{class:'chip '+v[0],style:'font-size:1rem;padding:4px 14px'},v[1])),
      h('div',{class:'svgwrap'},treeSVG(t,{cls:n=>n.cls||''})),
      h('p',{class:'mute'},'Azul: tipo de cada nó · laranja: conversão inserida pelo compilador.'),
      ms.length?ms.map(([k,x])=>h('div',{},h('span',{class:'chip '+(k==='bad'?'bad':'warn')},k==='bad'?'erro':k==='adv'?'advertência':'conversão'),' ',h('span',{html:x}))):h('div',{},h('span',{class:'chip ok'},'ok'),' tipos compatíveis, nada a converter.'));}
  [inp,dec].forEach(x=>x.addEventListener('input',run));
  document.querySelectorAll('[data-tc]').forEach(b=>b.onclick=()=>{inp.value=b.dataset.tc;run();});run();
})();
function tcLoad(code){$('#tcDecl').value='a:int, d:double, s:string';$('#tcIn').value=code;$('#tcIn').dispatchEvent(new Event('input'));goSec('semantica');}

/* =====================================================
   BACKPATCHING GENÉRICO
   ===================================================== */
const BP_PRE=[['Simulado Q6:  not (a < b) or (c < d and e < f)','not (a < b) or (c < d and e < f)','if'],
  ['a < b or c < d','a < b or c < d','expr'],['a < b and c < d','a < b and c < d','expr'],
  ['(a < b or c < d) and e < f','(a < b or c < d) and e < f','expr'],
  ['while (a < b)','a < b','while'],['if-else (a < b)','a < b','ifelse'],
  ['Curto-circuito: p != 0 and x / p > 1','p != 0 and x / p > 1','expr','p=0, x=5']];
const BP_KINDS=[['expr','só a expressão'],['if','if (…) x = 1'],['ifelse','if (…) x = 1 else x = 2'],['while','while (…) x = x + 1']];
function bpGen(src,kind){
  const B=langParse(src,{cond:true,flat:true});
  const snaps=[],ins=[],lists={},base=100,used={};let nM=0;
  const rows=()=>ins.map((x,k)=>({n:base+k,pre:x.pre,tgt:x.tgt,kind:x.kind}));
  const snap=(msg,hl=[],ph='')=>snaps.push({rows:rows(),lists:JSON.parse(JSON.stringify(lists)),msg,hl,next:base+ins.length,ph});
  const gen1=(pre,k)=>{ins.push({pre,tgt:null,kind:k});return base+ins.length-1;};
  const fix=(arr,l)=>arr.forEach(n=>{ins[n-base].tgt=l;});
  const nxt=()=>base+ins.length;
  const uniq=t=>{used[t]=(used[t]||0)+1;return used[t]>1?`${t} (#${used[t]})`:t;};
  const setL=(nm,v,f)=>{lists[`listav(${nm})`]=[...v];lists[`listaf(${nm})`]=[...f];};
  const F=a=>'{'+a.join(', ')+'}';
  snap(`Vamos numerar as instruções a partir de <b>${base}</b>. A expressão é lida da esquerda para a direita e cada pedaço gera suas instruções.`);
  function gen(n){
    if(n.t==='rel'){const nm=uniq(condText(n)),v=gen1(`if ${exprText(n.l)} ${n.op} ${exprText(n.r)} goto `,'v'),f=gen1('goto ','f');
      setL(nm,[v],[f]);
      snap(`<code>C → E1 rel E2</code> para <code>${nm}</code>: gera <b>2 desvios</b> com destino em branco. <code>listav = ${F([v])}</code>, <code>listaf = ${F([f])}</code>.`,[v,f],'C → E1 rel E2');
      return{v:[v],f:[f]};}
    if(n.t==='not'){const c=gen(n.c),nm=uniq(condText(n));setL(nm,c.f,c.v);
      snap(`<code>C → not C1</code>: <b>troca</b> as listas, sem gerar instrução nova. <code>listav(${nm}) = ${F(c.f)}</code>, <code>listaf(${nm}) = ${F(c.v)}</code>.`,[...c.v,...c.f],'C → not C1');
      return{v:c.f,f:c.v};}
    const l=gen(n.l),M=nxt(),mk=`M${++nM}.label`;lists[mk]=M;
    snap(`<code>M → ε</code> guarda o rótulo da <b>próxima instrução</b>: <b>${mk} = ${M}</b>. É aqui que começa a 2ª parte.`,[],`B → B1 ${n.t} M C`);
    const r=gen(n.r);let v,f;
    if(n.t==='or'){fix(l.f,M);
      snap(`<code>or</code>: <code>corrigir(B1.listaf = ${F(l.f)}, ${M})</code>. Se a 1ª parte é <b>falsa</b>, ainda dá para ser verdadeira: vai testar a 2ª.`,l.f,'B → B1 or M C');
      v=[...l.v,...r.v];f=r.f;
      const nm=uniq(condText(n));setL(nm,v,f);
      snap(`<code>listav = merge(B1.listav, C.listav) = ${F(v)}</code> (qualquer uma verdadeira basta) e <code>listaf = C.listaf = ${F(f)}</code>.`,[...v,...f],'B → B1 or M C');}
    else{fix(l.v,M);
      snap(`<code>and</code>: <code>corrigir(B1.listav = ${F(l.v)}, ${M})</code>. Se a 1ª parte é <b>verdadeira</b>, ainda precisa testar a 2ª.`,l.v,'B → B1 and M C');
      f=[...l.f,...r.f];v=r.v;
      const nm=uniq(condText(n));setL(nm,v,f);
      snap(`<code>listaf = merge(B1.listaf, C.listaf) = ${F(f)}</code> (qualquer uma falsa basta) e <code>listav = C.listav = ${F(v)}</code>.`,[...v,...f],'B → B1 and M C');}
    return{v,f};}
  const b=gen(B);
  if(kind==='expr'){}
  else if(kind==='if'){
    const M=nxt();lists['M.label']=M;snap(`<code>if (B) then M S</code>: <b>M.label = ${M}</b> (início do <code>S</code>).`,[],'S → if');
    const s=gen1('x = 1','plain');snap(`Corpo <code>S</code>: <code>x = 1</code> na posição ${s}.`,[s],'S → if');
    fix(b.v,M);snap(`<code>corrigir(B.listav = ${F(b.v)}, ${M})</code>: verdadeira ⇒ início do <code>S</code>.`,b.v,'S → if');
    const e=nxt();fix(b.f,e);snap(`<code>corrigir(B.listaf = ${F(b.f)}, novoLabel() = ${e})</code>: falsa ⇒ a instrução <b>seguinte ao S</b>.`,b.f,'S → if');}
  else if(kind==='ifelse'){
    const M1=nxt();lists['M1.label']=M1;snap(`<b>M1.label = ${M1}</b> (início do <code>then</code>).`,[],'S → if-else');
    const s1=gen1('x = 1','plain');snap(`<code>S1</code>: <code>x = 1</code>.`,[s1],'S → if-else');
    const n=gen1('goto ','n');lists['N.listav']=[n];snap(`<code>N → ε</code> emite <code>goto _</code> que <b>pula o else</b>. <code>N.listav = {${n}}</code>.`,[n],'S → if-else');
    const M2=nxt();lists['M2.label']=M2;snap(`<b>M2.label = ${M2}</b> (início do <code>else</code>).`,[],'S → if-else');
    const s2=gen1('x = 2','plain');snap(`<code>S2</code>: <code>x = 2</code>.`,[s2],'S → if-else');
    fix(b.v,M1);fix(b.f,M2);snap(`<code>corrigir(B.listav = ${F(b.v)}, M1 = ${M1})</code> e <code>corrigir(B.listaf = ${F(b.f)}, M2 = ${M2})</code>.`,[...b.v,...b.f],'S → if-else');
    const e=nxt();fix([n],e);snap(`<code>corrigir(N.listav, novoLabel() = ${e})</code>: o <code>goto</code> do fim do then sai para depois do else.`,[n],'S → if-else');}
  else{ // while: o teste foi gerado primeiro; M1 precisa ser o início do teste (base)
    const M1=base;lists['M1.label']=M1;
    const M2=nxt();lists['M2.label']=M2;snap(`<code>while M1 (B) M2 S</code>: <b>M1.label = ${M1}</b> (início do teste, para onde o laço volta) e <b>M2.label = ${M2}</b> (início do corpo).`,[],'S → while');
    const s=gen1('x = x + 1','plain');snap(`Corpo <code>S</code>: <code>x = x + 1</code> na posição ${s}.`,[s],'S → while');
    fix(b.v,M2);snap(`<code>corrigir(B.listav = ${F(b.v)}, M2.label = ${M2})</code>: verdadeira ⇒ entra no corpo.`,b.v,'S → while');
    const g=gen1('goto ','n');fix([g],M1);snap(`<code>gerar(goto M1.label)</code>: ao fim do corpo, <b>volta ao teste</b> (${M1}).`,[g],'S → while');
    const e=nxt();fix(b.f,e);snap(`<code>corrigir(B.listaf = ${F(b.f)}, novoLabel() = ${e})</code>: falsa ⇒ <b>depois do laço</b>.`,b.f,'S → while');}
  const last=snaps[snaps.length-1];last.final=true;last.open=kind==='expr';
  snaps.vars=[...condVars(B)];if(kind!=='expr')snaps.vars.push('x');
  return snaps;}
/* executa o código final com valores */
function bpExec(final,vars,kind){
  const rows=final.rows,base=100,end=final.next,V={...vars},steps=[],visited=[],evald=[];
  const OPS={'+':(a,b)=>a+b,'-':(a,b)=>a-b,'*':(a,b)=>a*b,'/':(a,b)=>a/b,'%':(a,b)=>a%b};
  const ev=e=>e.t==='num'?+e.v:e.t==='id'?(V[e.name]??0):OPS[e.op](ev(e.l),ev(e.r));
  const CM={'<':(a,b)=>a<b,'>':(a,b)=>a>b,'<=':(a,b)=>a<=b,'>=':(a,b)=>a>=b,'==':(a,b)=>a===b,'!=':(a,b)=>a!==b};
  const snap=(pc,msg,res)=>steps.push({pc,msg,res,V:{...V},visited:[...visited],evald:[...evald]});
  snap(null,'Pronto para executar a partir da instrução <b>100</b>.');
  let pc=base,n=0;
  while(n++<80){
    if(pc>=end){snap(null,`Chegou em <b>${pc}</b>: saiu do comando.`,kind==='expr'?null:'fim');break;}
    const r=rows[pc-base];visited.push(pc);
    if(r.kind==='plain'){const a=langParse(r.pre+';').list[0];V[a.name]=ev(a.e);snap(pc,`<code>${r.pre}</code> ⇒ <code>${a.name} = ${V[a.name]}</code>.`);pc++;continue;}
    if(r.kind==='v'){const m=r.pre.match(/^if (.+?) (<=|>=|==|!=|<|>) (.+?) goto $/);
      const L=langParse('z = '+m[1]+';').list[0].e,R=langParse('z = '+m[3]+';').list[0].e;
      const a=ev(L),b=ev(R);
      if(!isFinite(a)||!isFinite(b)){snap(pc,'<b>divisão por zero!</b> (é isso que o curto-circuito costuma evitar)','erro');break;}
      const t=CM[m[2]](a,b);evald.push(`${m[1]} ${m[2]} ${m[3]}  →  ${t?'verdadeiro':'falso'}`);
      if(t){snap(pc,`testa <code>${a} ${m[2]} ${b}</code>: <b>verdadeiro</b> ⇒ pula para ${r.tgt==null?'<b>VERDADEIRO</b> (fim da expressão)':'<b>'+r.tgt+'</b>'}.`);
        if(r.tgt==null){snap(null,'A expressão deu <b>VERDADEIRO</b>.','VERDADEIRO');break;}pc=r.tgt;}
      else{snap(pc,`testa <code>${a} ${m[2]} ${b}</code>: <b>falso</b> ⇒ segue para a próxima.`);pc++;}continue;}
    if(r.tgt==null){snap(pc,'<code>goto</code> com destino <b>FALSO</b> (fim da expressão).');snap(null,'A expressão deu <b>FALSO</b>.','FALSO');break;}
    snap(pc,`<code>goto ${r.tgt}</code>: desvio incondicional.`);pc=r.tgt;}
  if(n>=80)snap(null,'Muitos passos: laço sem fim com estes valores (mude as variáveis do teste).','erro');
  return steps;}
(function(){
  const fmt=v=>Array.isArray(v)?'{'+v.join(', ')+'}':String(v);
  const ROW=32,colr={v:['var(--ok)','mg2'],f:['var(--bad)','mr2'],n:['var(--acc)','mb2']};
  let kind='if',snaps=null,varsKey='';
  const sel=$('#bPre'),inp=$('#bIn'),lab=$('#bLab'),vals=$('#bVals');
  BP_PRE.forEach(([n],i)=>sel.append(h('option',{value:i},n)));
  const kp=seg($('#bKind'),BP_KINDS,'if',k=>{kind=k;go();});
  sel.onchange=()=>{const p=BP_PRE[sel.value];inp.value=p[1];varsKey='';if(p[3])vals.dataset.pre=p[3];else delete vals.dataset.pre;kp(p[2]);};
  inp.addEventListener('input',go);lab.addEventListener('change',()=>stp.set(snaps,'end'));
  const stp=stepper(st=>{
    const L={};
    if(lab.checked){const fin=snaps[snaps.length-1],t=new Set();fin.rows.forEach(r=>{if(r.tgt!=null&&r.kind!=='plain')t.add(r.tgt);});t.add(fin.next);
      [...t].sort((a,b)=>a-b).forEach((n,i)=>L[n]='L'+(i+1));}
    const tn=n=>L[n]||n;
    const all=[...st.rows.map(r=>({...r})),{n:st.next,next:true}];
    const lst=h('div',{class:'lst',style:'margin-right:112px'},all.map(r=>h('div',{class:'ln fixed'+(st.hl.includes(r.n)?' hl':''),'data-n':r.n},h('span',{class:'n',style:lab.checked?'width:4.5em':''},lab.checked?(L[r.n]?L[r.n]+':':''):r.n+':'),
      r.next?h('span',{class:'mute'},'(próxima instrução)')
      :r.kind==='plain'?r.pre:[r.pre,r.tgt==null?h('span',{class:'chip hole'},'_'+({v:'V',f:'F',n:'N'}[r.kind])):h('span',{class:'chip fill'+(st.hl.includes(r.n)?' pop':'')},tn(r.tgt))])));
    const svg=s('svg',{width:110,height:all.length*ROW,viewBox:`0 0 110 ${all.length*ROW}`});
    svg.append(s('defs',{},...Object.values(colr).map(([c,id])=>s('marker',{id,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,orient:'auto'},s('path',{d:'M0 0L10 5L0 10z',style:'fill:'+c})))));
    st.rows.forEach((r,i)=>{if(r.tgt==null||r.kind==='plain')return;
      const j=r.tgt-100,y1=i*ROW+ROW/2,y2=j*ROW+ROW/2,[c,id]=colr[r.kind],bulge=Math.min(100,26+Math.abs(j-i)*14);
      svg.append(s('path',{pathLength:1,class:st.hl.includes(r.n)?'draw':'',d:`M2 ${y1} C ${2+bulge} ${y1}, ${2+bulge} ${y2}, 6 ${y2}`,style:`stroke:${c};stroke-width:2.2;fill:none`,'marker-end':`url(#${id})`}));});
    const ls=Object.keys(st.lists);
    return h('div',{class:'row'},
      h('div',{style:'flex:1.3 1 380px'},h('div',{class:'lbl'},'código gerado ('+(st.ph||'início')+') · verde = se verdadeira · vermelho = se falsa · azul = goto'),h('div',{class:'arrows'},lst,svg)),
      h('div',{},h('div',{class:'lbl'},'listas e rótulos'),ls.length?h('div',{class:'kv'},ls.map(k=>[h('b',{},k),fmt(st.lists[k])])):h('span',{class:'mute'},'—'),
        h('div',{class:'act '+(st.final?'good':''),html:st.msg+(st.final?(st.open?'<br><b>Pronto:</b> os buracos <code>_V</code> e <code>_F</code> que sobraram são justamente <code>B.listav</code> e <code>B.listaf</code>. Quem usar este B (um <code>if</code> ou <code>while</code>) vai <b>corrigir</b> essas listas.':'<br><b>Pronto:</b> nenhum buraco restante ✔'):'')})));},{ms:1900});
  $('#bW').append(stp.el);
  function go(){
    try{snaps=bpGen(inp.value,kind);$('#bErr').textContent='';}catch(e){$('#bErr').textContent='⚠ '+e.message;return;}
    stp.set(snaps,'end');
    const key=snaps.vars.join(',');
    if(key!==varsKey){varsKey=key;vals.value=vals.dataset.pre||snaps.vars.map((v,i)=>v==='x'?'x=0':`${v}=${i+1}`).join(', ');}
    runExec();}
  function runExec(){
    if(!snaps)return;
    const V={};vals.value.split(/[,\s]+/).forEach(p=>{const m=p.match(/^(\w+)=(-?\d+(?:\.\d+)?)$/);if(m)V[m[1]]=+m[2];});
    const steps=bpExec(snaps[snaps.length-1],V,kind);
    const total=snaps[snaps.length-1].rows.filter(r=>r.kind==='v').length;
    const ex=stepper(st=>{
      const fin=snaps[snaps.length-1],vis=new Set(st.visited);
      const lst=h('div',{class:'lst'},fin.rows.map(r=>h('div',{class:'ln fixed'+(r.n===st.pc?' hl':'')+(vis.has(r.n)?'':' mute')},h('span',{class:'n'},r.n+':'),r.kind==='plain'?r.pre:[r.pre,r.tgt==null?h('span',{class:'chip hole'},'_'+(r.kind==='v'?'V':'F')):h('span',{class:'chip fill'},r.tgt)])));
      return h('div',{},h('div',{class:'row'},h('div',{style:'flex:1.2 1 320px'},h('div',{class:'lbl'},'instruções (apagadas = ainda não executadas)'),lst),
        h('div',{},h('div',{class:'lbl'},'variáveis'),h('div',{class:'kv'},Object.entries(st.V).map(([k,v])=>[h('b',{},k),String(v)])),
          h('div',{class:'lbl'},`comparações executadas: ${st.evald.length} de ${total}`),h('div',{class:'mono',html:st.evald.length?st.evald.join('<br>'):'—'}))),
        h('div',{class:'act '+(st.res?(st.res==='erro'?'bad':'good'):''),html:st.msg+(st.res&&st.res!=='erro'&&st.res!=='fim'?` <b>⇒ ${st.res}</b>`:'')}));},{ms:1000});
    $('#bX').replaceChildren(ex.el);ex.set(steps);}
  vals.addEventListener('input',runExec);
  sel.value=0;sel.onchange();
})();
function bpLoad(expr,kind,vals){$('#bIn').value=expr;if(vals)$('#bVals').dataset.pre=vals;else delete $('#bVals').dataset.pre;
  document.querySelectorAll('#bKind button')[['expr','if','ifelse','while'].indexOf(kind)].click();goSec('backpatching');}

/* =====================================================
   COLETA DE LIXO (grafo configurável)
   ===================================================== */
const GC_PRE={
  slide:{name:'Slides (A → B, ciclo D ⇄ E)',nodes:{R:[50,125],A:[170,125],B:[290,55],C:[290,195],D:[420,55],E:[420,195]},roots:['R'],
    edges:[['R','A'],['A','B'],['A','C'],['B','D'],['D','E'],['E','D']],cuts:[['A','B','cortar A → B']]},
  q9:{name:'Simulado Q9 (duas raízes)',nodes:{r1:[40,50],r2:[40,190],A:[160,50],D:[160,190],B:[290,120],C:[420,120],E:[300,225],F:[420,225]},roots:['r1','r2'],
    edges:[['r1','A'],['r2','D'],['A','B'],['D','B'],['B','C'],['E','F'],['F','E']],cuts:[['r2','D','r2 = null'],['r1','A','r1 = null']]}};
(function(){
  let pre='slide',mode='rc',P,edges,freed,marked,swept,txt,done;
  const rcOf=n=>edges.filter(e=>e[1]===n).length;
  function reach(){const seen=new Set(P.roots),q=[...P.roots];while(q.length){const x=q.pop();edges.filter(e=>e[0]===x).forEach(e=>{if(!seen.has(e[1])){seen.add(e[1]);q.push(e[1]);}});}return seen;}
  function reset(){P=GC_PRE[pre];edges=P.edges.map(e=>[...e]);freed=new Set();marked=new Set();swept=false;done=new Set();
    txt=pre==='q9'?'Duas raízes (<code>r1</code>, <code>r2</code>). <code>B</code> é compartilhado por <code>A</code> e <code>D</code>. <code>E</code> e <code>F</code> apontam um para o outro e <b>nenhuma raiz</b> chega neles. Faça <code>r2 = null</code> e depois <code>r1 = null</code>.'
      :'Grafo de objetos. <code>R</code> é a raiz (pilha/globais). <code>D</code> e <code>E</code> apontam um para o outro (ciclo). Clique em <b>cortar A → B</b>.';
    buttons();draw();}
  function cascade(){const gone=[];let ch=true;while(ch){ch=false;for(const n of Object.keys(P.nodes)){
    if(P.roots.includes(n)||freed.has(n))continue;if(rcOf(n)===0){freed.add(n);gone.push(n);edges=edges.filter(e=>e[0]!==n);ch=true;}}}return gone;}
  function buttons(){
    const b=$('#gBtns');b.replaceChildren(
      ...P.cuts.map(([a,c,l],i)=>h('button',{class:'btn pri',id:'gc'+i,onclick:()=>cut(i)},'✂ '+l)),
      h('button',{class:'btn',id:'gMark',onclick:doMark},'1. marcar'),h('button',{class:'btn',id:'gSweep',onclick:doSweep},'2. varrer'),h('button',{class:'btn',onclick:reset},'reiniciar'));}
  function cut(i){const[a,c]=P.cuts[i];done.add(i);edges=edges.filter(e=>!(e[0]===a&&e[1]===c));
    if(mode==='rc'){const gone=cascade(),rch=reach(),lk=Object.keys(P.nodes).filter(n=>!freed.has(n)&&!rch.has(n));
      txt=`Referência cortada. ${gone.length?`Contador zerou ⇒ <b>liberado na hora</b>: <code>${gone.join(', ')}</code> (e isso reduziu os contadores dos objetos para onde eles apontavam).`:'Nenhum contador chegou a 0 (ainda há quem aponte para eles).'} ${lk.length?`Ficaram <code>${lk.join('</code>, <code>')}</code> sem raiz alcançando mas com rc ≥ 1 (apontam entre si) ⇒ <b>vazamento!</b> Reference Counting não libera ciclos.`:'Nada vazou.'}`;}
    else txt='Referência cortada. Nada foi liberado ainda: o coletor só age quando roda. Clique em <b>1. marcar</b>.';
    draw();}
  function doMark(){marked=reach();txt=`<b>Marcar</b>: partindo das raízes, tudo que é alcançável fica verde (<code>${[...marked].filter(x=>!P.roots.includes(x)).join(', ')||'—'}</code>). <b>O programa está suspenso</b> durante a coleta.`;draw();}
  function doSweep(){const gone=Object.keys(P.nodes).filter(n=>!marked.has(n)&&!freed.has(n));gone.forEach(n=>freed.add(n));edges=edges.filter(e=>!freed.has(e[0])&&!freed.has(e[1]));swept=true;
    txt=`<b>Varrer</b>: o que não foi marcado é liberado: <code>${gone.join(', ')||'nada'}</code>. <b>Ciclos também são coletados</b> ✔ (vantagem do Mark and Sweep).`;draw();}
  function draw(){
    const N=P.nodes,svg=s('svg',{viewBox:'0 0 500 260',width:500});
    svg.append(s('defs',{},s('marker',{id:'ga',viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,orient:'auto'},s('path',{d:'M0 0L10 5L0 10z',style:'fill:var(--mute)'}))));
    edges.forEach(([a,b])=>{const[x1,y1]=N[a],[x2,y2]=N[b],dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L;
      const rev=edges.some(e=>e[0]===b&&e[1]===a);let d;
      if(rev){const nx=-uy*26,ny=ux*26;d=`M${x1+ux*20+nx*0.4} ${y1+uy*20+ny*0.4} Q${(x1+x2)/2+nx} ${(y1+y2)/2+ny} ${x2-ux*24+nx*0.4} ${y2-uy*24+ny*0.4}`;}
      else d=`M${x1+ux*22} ${y1+uy*22} L${x2-ux*24} ${y2-uy*24}`;
      svg.append(s('path',{d,style:'stroke:var(--mute);stroke-width:1.8;fill:none','marker-end':'url(#ga)'}));});
    const rch=reach(),anyCut=done.size>0;
    Object.keys(N).forEach(n=>{const[x,y]=N[n],f=freed.has(n),isR=P.roots.includes(n);
      const cls='nd'+(f?' dim':(mode==='ms'&&marked.has(n)&&!isR)?' mark':(mode==='rc'&&anyCut&&!isR&&!rch.has(n))?' dead':'');
      const g=s('g',{class:cls},s('circle',{cx:x,cy:y,r:22,style:isR?'stroke-dasharray:2 3':''}),s('text',{x,y},n));
      if(!f&&!isR&&mode==='rc')g.append(s('text',{class:'ann',x,y:y+36},'rc='+rcOf(n)));
      if(f)g.append(s('text',{class:'small',x,y:y+36},'liberado'));
      if(isR)g.append(s('text',{class:'small',x,y:y+36},'raiz'));
      svg.append(g);});
    $('#gSvg').replaceChildren(svg);$('#gTxt').innerHTML=txt;
    P.cuts.forEach((_,i)=>{$('#gc'+i).disabled=done.has(i);});
    $('#gMark').style.display=$('#gSweep').style.display=mode==='ms'?'':'none';
    $('#gMark').disabled=marked.size>0||swept;$('#gSweep').disabled=marked.size===0||swept;}
  seg($('#gPreSeg'),Object.entries(GC_PRE).map(([k,v])=>[k,v.name]),'slide',k=>{pre=k;reset();});
  seg($('#gSeg'),[['rc','Reference Counting'],['ms','Mark and Sweep']],'rc',m=>{mode=m;reset();});
  window.gcLoad=(p,m)=>{pre=p;mode=m||'rc';document.querySelectorAll('#gPreSeg button')[p==='q9'?1:0].click();document.querySelectorAll('#gSeg button')[mode==='ms'?1:0].click();goSec('execucao');};
})();
