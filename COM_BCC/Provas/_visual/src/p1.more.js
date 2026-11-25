/* =====================================================
   LÉXICO: AFD animado
   ===================================================== */
(function(){
  const DF={
    num:{regex:'[0-9]+ ( "." [0-9]+ )?',
      states:[{id:'q0',x:70,y:90},{id:'q1',x:220,y:90,fin:1},{id:'q2',x:370,y:90},{id:'q3',x:520,y:90,fin:1}],
      edges:[['q0','q1','dígito',c=>/\d/.test(c)],['q1','q1','dígito',c=>/\d/.test(c)],['q1','q2','.',c=>c==='.'],['q2','q3','dígito',c=>/\d/.test(c)],['q3','q3','dígito',c=>/\d/.test(c)]],
      ex:['12.50','3.','.5','007']},
    id:{regex:'[a-zA-Z_] [a-zA-Z0-9_]*',
      states:[{id:'q0',x:110,y:90},{id:'q1',x:330,y:90,fin:1}],
      edges:[['q0','q1','letra ou _',c=>/[A-Za-z_]/.test(c)],['q1','q1','letra, dígito ou _',c=>/\w/.test(c)]],
      ex:['total_2','3total','_x','a-b']}};
  let cur='num';
  function run(src,D){
    const steps=[];let st='q0',i=0;
    const snap=(state,edge,pos,msg,kind,end)=>steps.push({state,edge,pos,msg,kind,end});
    snap('q0',null,0,`Começa no estado <b>q0</b> (inicial). Lê um caractere por vez e segue a seta que combina com ele.`);
    for(;i<src.length;i++){
      const c=src[i],e=D.edges.findIndex(x=>x[0]===st&&x[3](c));
      if(e<0){snap(st,null,i,`Em <b>${st}</b> lendo <code>${c}</code>: <b>não existe seta</b> para esse caractere ⇒ <b>REJEITA</b>.`,'bad',true);return steps;}
      st=D.edges[e][1];snap(st,e,i+1,`Leu <code>${c}</code> (${D.edges[e][2]}): vai para <b>${st}</b>.`);}
    const fin=D.states.find(x=>x.id===st).fin;
    snap(st,null,src.length,fin?`Acabou o texto em <b>${st}</b>, que é <b>final</b> (círculo duplo) ⇒ <b>ACEITA</b> ✔`:`Acabou o texto em <b>${st}</b>, que <b>não é final</b> ⇒ <b>REJEITA</b> (faltou algo).`,fin?'good':'bad',true);
    return steps;}
  function svgOf(D,s){
    const svg=s2('svg',{viewBox:`0 0 ${Math.max(...D.states.map(x=>x.x))+90} 190`,width:Math.max(...D.states.map(x=>x.x))+90,role:'img','aria-label':'AFD'});
    svg.append(s2('defs',{},s2('marker',{id:'dm',viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,orient:'auto'},s2('path',{d:'M0 0L10 5L0 10z',style:'fill:var(--mute)'}))));
    const P=Object.fromEntries(D.states.map(x=>[x.id,x]));
    svg.append(s2('path',{class:'de',d:`M${P.q0.x-52} ${P.q0.y} L${P.q0.x-24} ${P.q0.y}`,'marker-end':'url(#dm)'}));
    D.edges.forEach(([a,b,l],k)=>{const A=P[a],B=P[b],on=s&&s.edge===k;let d,lx,ly;
      if(a===b){d=`M${A.x-12} ${A.y-23} C${A.x-30} ${A.y-70} ${A.x+30} ${A.y-70} ${A.x+12} ${A.y-23}`;lx=A.x;ly=A.y-66;}
      else{d=`M${A.x+24} ${A.y} L${B.x-26} ${B.y}`;lx=(A.x+B.x)/2;ly=A.y-10;}
      svg.append(s2('path',{class:'de'+(on?' on':''),d,'marker-end':'url(#dm)'}),s2('text',{class:'dl',x:lx,y:ly},l));});
    D.states.forEach(x=>{const on=s&&s.state===x.id,cl='ds'+(x.fin?' fin':'')+(on?(s.end?(s.kind==='good'?' ok':' bad'):' on'):'');
      const g=s2('g',{class:cl},s2('circle',{cx:x.x,cy:x.y,r:24}));
      if(x.fin)g.append(s2('circle',{class:'ring',cx:x.x,cy:x.y,r:30,style:'stroke:var(--line2);stroke-width:1.8;fill:none'}));
      g.append(s2('text',{x:x.x,y:x.y},x.id));svg.append(g);});
    return svg;}
  const s2=s;
  const stp=stepper(st=>{
    const src=$('#dfaIn').value,D=DF[cur];
    return h('div',{},h('div',{class:'svgwrap'},svgOf(D,st)),
      h('div',{class:'scan'},[...src].map((c,k)=>h('span',{class:k<st.pos?'id':(k===st.pos&&!st.end?'look':'ahead')},c))),
      h('div',{class:'act '+(st.kind||''),html:st.msg}));},{ms:900});
  $('#dfaW').append(stp.el);
  function go(){stp.set(run($('#dfaIn').value,DF[cur]));}
  seg($('#dfaSeg'),[['num','número'],['id','identificador']],'num',k=>{cur=k;$('#dfaRe').textContent=DF[k].regex;
    $('#dfaEx').replaceChildren(...DF[k].ex.map(x=>h('button',{class:'btn',onclick:()=>{$('#dfaIn').value=x;go();}},x)));
    $('#dfaIn').value=DF[k].ex[0];go();});
  $('#dfaIn').addEventListener('input',go);
})();

/* =====================================================
   CÓDIGO → EXECUTÁVEL (gcc) e AOT × interpretador × JIT
   ===================================================== */
(function(){
  const S=[
    {f:'prog.c',t:null,why:'O ponto de partida: o código que você escreveu.',code:'#include <stdio.h>\n#define N 3\nint main() {\n    printf("%d\\n", N * 2);\n}'},
    {f:'prog.i',t:'cpp',flag:'gcc -E prog.c -o prog.i',why:'<b>Pré-processador</b>: cola o conteúdo de <code>#include</code> e troca as macros (<code>N</code> vira <code>3</code>). Ainda é texto C.',code:'/* ... centenas de linhas de stdio.h ... */\nextern int printf(const char *, ...);\nint main() {\n    printf("%d\\n", 3 * 2);\n}'},
    {f:'prog.s',t:'cc1',flag:'gcc -S prog.c',why:'<b>Compilador</b> propriamente dito (todas as fases das aulas: léxico → ... → geração). A saída é <b>assembly</b>, ainda texto legível.',code:'main:\n    push  rbp\n    mov   rbp, rsp\n    mov   esi, 6        ; 3*2 já calculado (otimização)\n    lea   rdi, [.LC0]\n    call  printf        ; endereço ainda desconhecido\n    pop   rbp\n    ret'},
    {f:'prog.o',t:'as',flag:'gcc -c prog.c',why:'<b>Montador</b>: traduz assembly em <b>bytes</b> (código objeto). Repare no <code>call</code>: o endereço do <code>printf</code> fica <b>zerado</b>, anotado para depois (parece com o <i>backpatching</i>!).',code:'55 48 89 e5 be 06 00 00 00\n48 8d 3d 00 00 00 00   ← endereço do texto: a preencher\ne8 00 00 00 00         ← call printf: a preencher\n5d c3'},
    {f:'prog',t:'ld',flag:'gcc prog.c -o prog',why:'<b>Ligador</b> (linker): junta <code>prog.o</code> com as bibliotecas (a <code>libc</code>, onde mora o <code>printf</code>) e <b>preenche os endereços</b> que estavam em branco. O resultado é o executável.',code:'e8 5a ff ff ff         ← call printf (agora aponta p/ a libc)\n/* + cabeçalho ELF, seções .text .data, ... */'}];
  const stp=stepper((st,i)=>h('div',{},
    h('div',{class:'flow'},S.map((x,k)=>[k?h('span',{class:'tool'+(k===i?' on':'')},x.t):null,h('span',{class:'ar'},k?'→':''),h('span',{class:'file'+(k<=i?' on':'')},x.f)])),
    h('div',{class:'row'},h('div',{html:`<b>${st.t?'Programa: <code>'+st.t+'</code>':'Entrada'}</b><p>${st.why}</p>${st.flag?'<p class="mute">Para fazer só até aqui no terminal: <code>'+st.flag+'</code></p>':''}`}),
      h('div',{},h('div',{class:'lbl'},'conteúdo de '+st.f),h('pre',{},st.code)))),{ms:2600});
  $('#gccW').append(stp.el);stp.set(S);

  /* AOT × interpretador × JIT */
  const rng=$('#aotN'),W=$('#aotW');
  const C_AOT=40,R_NAT=1,R_INT=8,K=10,C_JIT=20;
  function draw(){
    const N=+rng.value;$('#aotNv').textContent=N;
    const lanes=[
      {n:'AOT (gcc)',seg:[['c',C_AOT],['n',N*R_NAT]],note:'compila <b>tudo antes</b>, depois roda rápido',first:C_AOT},
      {n:'Interpretador (CPython)',seg:[['i',N*R_INT]],note:'traduz e executa <b>linha a linha</b>, toda vez',first:R_INT},
      {n:'JIT (JVM, V8)',seg:[['i',Math.min(N,K)*R_INT],...(N>K?[['c',C_JIT],['n',(N-K)*R_NAT]]:[])],note:`interpreta; quando um trecho fica <b>quente</b> (${K}+ repetições) compila e acelera`,first:R_INT}];
    const tot=lanes.map(l=>l.seg.reduce((a,x)=>a+x[1],0)),mx=Math.max(...tot),best=Math.min(...tot);
    W.replaceChildren(...lanes.map((l,k)=>h('div',{class:'lane'},h('div',{class:'nm'},h('b',{},l.n+(tot[k]===best?' 🏆':'')),h('span',{class:'mute'},`total ≈ ${tot[k]} · 1ª saída em ≈ ${l.first}`)),
      h('div',{class:'bar'},l.seg.map(([c,v])=>h('i',{class:c,'data-w':v/mx*100,title:{c:'compilar',i:'interpretar',n:'rodar código nativo'}[c]+' ('+v+')'}))),h('div',{class:'mute',html:l.note}))));
    requestAnimationFrame(()=>requestAnimationFrame(()=>W.querySelectorAll('i[data-w]').forEach(e=>e.style.width=e.dataset.w+'%')));}
  rng.addEventListener('input',draw);draw();
})();

/* =====================================================
   CAÇA-ERROS (Q1 / Q2)
   ===================================================== */
(function(){
  const TY={lex:'léxico',sin:'sintático',sem:'semântico',exe:'execução'};
  const PROGS={
    q2:[['int main()',[]],['{',[]],['    int v[4], i, 3total;',[['lex','<code>3total</code>: começa com dígito, então não é identificador; e não é número. Nenhum token casa ⇒ o <b>scanner</b> reclama.']]],
      ['    for (i = 0; i <= 4; i++',[['sin','falta o <code>)</code>: todos os tokens são válidos, o erro é a <b>ordem</b>; só o parser, com a gramática, percebe.'],['exe','<code>i &lt;= 4</code> deixa <code>i</code> chegar a 4, mas <code>v</code> só tem índices 0 a 3. O compilador C <b>não confere limites</b>: comportamento indefinido em execução. (Só é "o" erro de execução depois de corrigir os outros.)']]],
      ['    {',[]],['        v[i] = i * 2;',[]],['        k = v[i] + 1;',[['sem','<code>k</code> nunca foi declarada. A estrutura da atribuição está certa; só a <b>tabela de símbolos</b> sabe que falta a declaração.']]],['    }',[]],['    return 0;',[]],['}',[]]],
    novo:[['int main() {',[]],['    int n = 10, 2x;',[['lex','<code>2x</code>: dígito seguido de letra, nenhum token casa.']]],['    float f = "texto";',[['sem','atribuir uma <b>string</b> a um <code>float</code>: tipos incompatíveis. Os tokens e a ordem estão corretos.']]],
      ['    if (n > 5 {',[['sin','falta <code>)</code> depois da condição.']]],['        f = f + n;',[]],['    }',[]],['    n = n / (n - 10);',[['exe','com <code>n = 10</code>, o divisor vale 0: <b>divisão por zero em execução</b>. O compilador não calcula valores de variáveis.']]],['    return 0;',[]],['}',[]]]};
  let cur='q2',flags,checked;
  const W=$('#huntW');
  function draw(){
    const P=PROGS[cur];let right=0,total=0,wrong=0;
    const rows=P.map(([txt,errs],i)=>{
      const want=new Set(errs.map(e=>e[0]));
      const btns=Object.keys(TY).map(t=>{const on=flags[i].has(t);let cl='fl'+(on?' on':'');
        if(checked){if(on&&want.has(t)){cl='fl ok';right++;}else if(on){cl='fl bad';wrong++;}else if(want.has(t)){cl='fl miss';}}
        return h('button',{class:cl,onclick:()=>{if(checked)return;on?flags[i].delete(t):flags[i].add(t);draw();}},TY[t]);});
      total+=want.size;
      return h('div',{class:'cl'+(flags[i].size?' hl':'')},h('span',{class:'n'},i+1),h('span',{class:'tx'},txt||' '),h('span',{},btns));});
    W.replaceChildren(h('div',{class:'code'},rows),
      h('div',{class:'ctrl'},h('button',{class:'btn pri',onclick:()=>{checked=true;draw();}},'conferir'),h('button',{class:'btn',onclick:reset},'recomeçar'),
        checked?h('span',{class:'chip '+(right===total&&!wrong?'ok':'warn')},`${right} de ${total} erros achados · ${wrong} marcação(ões) errada(s)`):h('span',{class:'mute'},'Clique no tipo de erro de cada linha (uma linha pode ter mais de um).')),
      checked?h('div',{},P.flatMap(([txt,errs],i)=>errs.map(([t,why])=>h('div',{class:'act'},h('b',{},`Linha ${i+1} · ${TY[t]}: `),h('span',{html:why}))))):null);}
  function reset(){flags=PROGS[cur].map(()=>new Set());checked=false;draw();}
  seg($('#huntSeg'),[['q2','Programa 1 (Q2 do simulado)'],['novo','Programa 2']],'q2',k=>{cur=k;reset();});
})();

/* =====================================================
   ESCOPO LÉXICO × DINÂMICO (Q4)
   ===================================================== */
(function(){
  let mode='lex';
  const code=['int x = 5;','int f() { return x; }','int g() { int x = 20; return f() + x; }','// main chama g()'];
  const steps=[
    {hl:0,fr:['main'],msg:'Começa em <code>main</code>. A variável global <code>x = 5</code> mora na área estática.'},
    {hl:3,fr:['main','g'],msg:'<code>main</code> chama <code>g()</code>. O quadro de <code>g</code> ganha <b>seu próprio</b> <code>x = 20</code> (variável local, esconde o global dentro de g).'},
    {hl:2,fr:['main','g','f'],msg:'<code>g</code> chama <code>f()</code>: novo quadro no topo da pilha. <code>f</code> não tem <code>x</code> próprio.'},
    {hl:1,fr:['main','g','f'],look:true,msg:null},
    {hl:2,fr:['main','g'],done:true,msg:null}];
  const stp=stepper((st)=>{
    const lex=mode==='lex';
    let msg=st.msg;
    if(st.look)msg=lex?'<b>Escopo léxico</b>: o <code>x</code> de <code>f</code> é o que estava <b>visível onde f foi escrita</b> (no texto): o global. Valor <b>5</b>. A pilha de chamadas é ignorada.'
      :'<b>Escopo dinâmico</b>: procura <code>x</code> subindo a <b>cadeia de chamadas</b>: <code>f</code> não tem; quem chamou foi <code>g</code>, que tem <code>x = 20</code>. Valor <b>20</b>.';
    if(st.done)msg=lex?'<code>f()</code> devolveu 5. <code>g</code> calcula <code>5 + 20 = <b>25</b></code>. (C usa escopo léxico: imprime 25.)':'<code>f()</code> devolveu 20. <code>g</code> calcula <code>20 + 20 = <b>40</b></code>.';
    const useG=(st.look||st.done)&&!lex,useGl=(st.look||st.done)&&lex;
    return h('div',{},h('div',{class:'row'},
      h('div',{},h('div',{class:'lbl'},'código'),h('div',{class:'code'},code.map((c,i)=>h('div',{class:'cl'+(st.hl===i?' hl':'')},h('span',{class:'tx'},c))))),
      h('div',{},h('div',{class:'lbl'},'área estática'),h('div',{class:'fr',style:'animation:none;border-color:'+(useGl?'var(--ok)':'var(--line2)')+(useGl?';background:var(--ok-soft)':'')},'x = 5 (global)'),
        h('div',{class:'lbl'},'pilha de chamadas (topo embaixo)'),h('div',{class:'frames'},st.fr.map((f,i)=>h('div',{class:'fr',style:'animation:none;border-color:'+(f==='g'&&useG?'var(--ok)':'var(--line2)')+(f==='g'&&useG?';background:var(--ok-soft)':'')},f==='main'?'main':f==='g'?'g()   x = 20':'f()   (sem x)'))))),
      h('div',{class:'act',html:msg}));},{ms:2200});
  $('#escW').append(stp.el);
  seg($('#escSeg'),[['lex','escopo léxico'],['din','escopo dinâmico']],'lex',m=>{mode=m;stp.set(steps,stp.el?undefined:0);});
  stp.set(steps);
})();

/* =====================================================
   VÍNCULO ESTÁTICO × DINÂMICO (Q6) — vtable
   ===================================================== */
(function(){
  const code=['A x = new B();','x.f();','x.g();'];
  const steps=[
    {hl:-1,msg:'<code>class B extends A</code>: ambas definem <code>f()</code> (de instância) e <code>g()</code> (<code>static</code>).'},
    {hl:0,x:1,o:1,msg:'<code>A x = new B()</code>: a variável <code>x</code> tem <b>tipo declarado A</b>, mas o objeto criado no heap é <b>de verdade um B</b>. O objeto guarda um ponteiro para a <b>vtable da classe B</b>.'},
    {hl:1,x:1,o:1,v:'B',m:'f',msg:'<code>x.f()</code> é método de instância ⇒ <b>vínculo dinâmico</b>: em tempo de execução segue <code>x</code> → objeto → vtable de <b>B</b> → <code>B.f</code>. Imprime <b>B.f</b>.'},
    {hl:2,x:1,s:1,msg:'<code>x.g()</code> é <code>static</code> ⇒ <b>vínculo estático</b>: o <b>compilador</b> olha o <b>tipo declarado</b> de <code>x</code> (A) e já escreve a chamada para <code>A.g</code>. Não passa pela vtable. Imprime <b>A.g</b>.'}];
  const stp=stepper(st=>h('div',{},h('div',{class:'row'},h('div',{class:'code'},code.map((c,i)=>h('div',{class:'cl'+(st.hl===i?' hl':'')},h('span',{class:'tx'},c)))),h('div',{})),
    h('div',{class:'vt',style:'margin-top:12px'},
      h('div',{class:'bx2'+(st.x?' on':'')},h('h4',{},'variável (pilha)'),h('div',{class:'vr'+(st.s?' on':'')},'x : tipo declarado A'),st.s?h('div',{class:'mute'},'(decidido na compilação)'):null),
      h('div',{class:'bx2'+(st.o?' on':'')},h('h4',{},'objeto (heap)'),h('div',{class:'vr'+(st.v?' on':'')},st.o?'classe real: B':'—'),st.o?h('div',{class:'mute'},'ponteiro → vtable de B'):null),
      h('div',{class:'bx2'+(st.v?' on':'')},h('h4',{},'vtables'),h('div',{class:'mono'},'A: f → A.f'),h('div',{class:'mono vr'+(st.v?' on':'')},'B: f → B.f'),h('div',{class:'mute'},'g é static: não entra na vtable'))),
    st.v?h('div',{class:'out',style:'margin-top:10px'},'B.f'):st.s?h('div',{class:'out',style:'margin-top:10px'},'B.f\nA.g'):null,
    h('div',{class:'act',html:st.msg})),{ms:2600});
  $('#vtW').append(stp.el);stp.set(steps);
})();

/* =====================================================
   AMBIGUIDADE (Q9)
   ===================================================== */
(function(){
  const N=(l,...k)=>({label:l,kids:k}),Tm=l=>({label:l,kids:[],cls:'term'});
  const E=(...k)=>N('E',...k);
  const amb=[E(E(Tm('id')),Tm('+'),E(E(Tm('id')),Tm('*'),E(Tm('id')))),E(E(E(Tm('id')),Tm('+'),E(Tm('id'))),Tm('*'),E(Tm('id')))];
  const F=x=>N('F',Tm(x)),T1=(x)=>N('T',F(x));
  const fixed=N('E',N('E',T1('id')),Tm('+'),N('T',N('T',F('id')),Tm('*'),F('id')));
  const W=$('#ambW');
  seg($('#ambSeg'),[['a','Gramática ambígua'],['f','Gramática corrigida']],'a',k=>{
    if(k==='a')W.replaceChildren(h('p',{html:'<code>E → E + E | E * E | id</code> &nbsp; Para <code>id + id * id</code> existem <b>duas</b> árvores diferentes ⇒ <b>ambígua</b>:'}),
      h('div',{class:'row'},h('div',{},h('div',{class:'lbl'},'árvore 1 = id + (id * id)  ✔ precedência certa'),h('div',{class:'svgwrap'},treeSVG(amb[0],{vh:56,minU:44,cls:n=>n.cls||''}))),
        h('div',{},h('div',{class:'lbl'},'árvore 2 = (id + id) * id  ✘ ignora a precedência'),h('div',{class:'svgwrap'},treeSVG(amb[1],{vh:56,minU:44,cls:n=>n.cls||''})))),
      h('div',{class:'act bad',html:'Por que é ruim? A árvore decide <b>quem é calculado primeiro</b>. Com a 2ª árvore, <code>2 + 3 * 4</code> daria 20 em vez de 14. E um parser LR bate num conflito <b>shift/reduce</b> (teste no laboratório: preset "Q9").'}));
    else W.replaceChildren(h('p',{html:'<code>E → E + T | T</code>, <code>T → T * F | F</code>, <code>F → id</code> &nbsp; Uma árvore só:'}),
      h('div',{class:'svgwrap'},treeSVG(fixed,{vh:56,minU:44,cls:n=>n.cls||''})),
      h('div',{class:'row'},h('div',{class:'tip',html:'<b>Precedência</b> = nível. O que fica <b>mais fundo</b> na árvore é calculado primeiro. Por isso <code>*</code> mora no nível <code>T</code> (abaixo de <code>E</code> que cuida do <code>+</code>).'}),
        h('div',{class:'tip',html:'<b>Associatividade</b> = lado da recursão. <code>E → <b>E</b> + T</code> (recursão à <b>esquerda</b>) ⇒ <code>a+b+c</code> = <code>(a+b)+c</code>.'})),
      h('button',{class:'btn',onclick:()=>labLoad('E -> E + T | T\nT -> T * F | F\nF -> id','id + id * id','tab')},'ver a tabela SLR desta gramática →'));});
})();

/* =====================================================
   PÓS-FIXA com pilha (Q16 / Q17 / Q24)
   ===================================================== */
(function(){
  const inp=$('#pfIn'),vals=$('#pfVal'),W=$('#pfW');
  function run(){
    let ast;try{ast=parseStmt(inp.value);if(ast.t==='asg')ast=ast.e;}catch(e){W.replaceChildren(h('div',{class:'err'},'⚠ '+e.message));return;}
    const env={};vals.value.split(/[,\s]+/).forEach(p=>{const m=p.match(/^(\w+)=(-?\d+(?:\.\d+)?)$/);if(m)env[m[1]]=+m[2];});
    const toks=post(ast),steps=[];let st=[];
    steps.push({i:-1,st:[],msg:'Regra: <b>operando</b> ⇒ empilha. <b>operador</b> ⇒ desempilha 2, combina, empilha o resultado.'});
    toks.forEach((t,i)=>{
      if(/^[+\-*\/]$/.test(t)){const b=st.pop(),a=st.pop();
        const v=t==='+'?a.v+b.v:t==='-'?a.v-b.v:t==='*'?a.v*b.v:a.v/b.v;
        st=[...st,{x:`(${a.x} ${t} ${b.x})`,v}];
        steps.push({i,st:[...st],msg:`<code>${t}</code>: tira <code>${b.x}</code> e <code>${a.x}</code>, calcula <code>${a.v} ${t} ${b.v} = ${+v.toFixed(4)}</code> e empilha o resultado.`});}
      else{const v=/^\d/.test(t)?+t:(env[t]??NaN);st=[...st,{x:t,v}];
        steps.push({i,st:[...st],msg:`<code>${t}</code> é operando ⇒ empilha${isNaN(v)?' (defina o valor de '+t+' acima)':' (valor '+v+')'}.`});}});
    const stp=stepper((s)=>h('div',{},
      h('div',{class:'lbl'},'pós-fixa (lida da esquerda para a direita)'),h('div',{},toks.map((t,k)=>h('span',{class:'chip'+(k===s.i?' warn':k<s.i?' ok':'')},t))),
      h('div',{class:'row',style:'margin-top:10px'},h('div',{style:'flex:0 0 200px'},h('div',{class:'lbl'},'pilha (topo em cima)'),
        h('div',{class:'opstack'},s.st.map(x=>h('div',{},x.x.length>14?'…'+x.x.slice(-12):x.x,' = ',+(x.v||0).toFixed(3))))),
        h('div',{},h('div',{class:'act',html:s.msg}))),
      s.i===toks.length-1?h('div',{class:'act good',html:`Sobrou <b>um</b> item: o resultado, <code>${s.st[0].x}</code> = <b>${+(s.st[0].v).toFixed(4)}</b>. (Se sobrar mais de um, ou faltar operando, a pós-fixa estava malformada.)`}):null),{ms:1100});
    W.replaceChildren(h('p',{html:'Pós-fixa gerada: <code>'+toks.join(' ')+'</code>'}),stp.el);stp.set(steps);}
  [inp,vals].forEach(x=>x.addEventListener('input',run));run();
})();
