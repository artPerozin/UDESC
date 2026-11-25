/* =====================================================
   COMECE AQUI: viagem pelas fases
   ===================================================== */
(function(){
  const stages=[
    {n:'Léxica',s:'scanner',c:'var(--c1)',q:'Isto forma um token válido?',err:'<code>1A</code>, <code>#</code>, string sem fechar',
     out:()=>h('div',{},['id(a)','=','num(2)','*','id(b)','+','id(c)'].map(t=>h('span',{class:'chip'},t))),
     desc:'Lê <b>caracteres</b> e devolve <b>tokens</b> (as "palavras" da linguagem). No trabalho: <code>Lexico.x</code> (Alex).'},
    {n:'Sintática',s:'parser',c:'var(--c2)',q:'Os tokens estão na ordem certa?',err:'falta <code>)</code>',
     out:()=>h('div',{class:'svgwrap'},treeSVG(toTree(parseStmt('a = 2 * b + c')),{vh:60})),
     desc:'Confere a gramática e monta a <b>árvore</b> (AST). No trabalho: <code>Sintatico.y</code> (Happy).'},
    {n:'Semântica',s:'tipos e declarações',c:'var(--c3)',q:'Isto faz sentido?',err:'<code>int x = "a";</code>',
     out:()=>h('div',{class:'svgwrap'},treeSVG(typeTree(parseStmt('a = 2 * b + c'),{a:'int',b:'int',c:'int'},[]),{vh:60})),
     desc:'Anota a árvore com <b>tipos</b> (em azul), consulta a tabela de símbolos, insere coerções. No trabalho: <code>Semantico.hs</code>.'},
    {n:'Cód. intermediário',s:'3 endereços',c:'var(--c4)',q:'Como fica numa forma linear, independente da máquina?',err:'—',
     out:()=>h('div',{class:'lst'},genTAC(parseStmt('a = 2 * b + c'),false).code.map((x,i)=>h('div',{class:'ln'},h('span',{class:'n'},i+1),x))),
     desc:'Transforma a árvore numa lista de passos simples: <code>x = y op z</code>, usando temporários (<code>t1</code>, <code>t2</code>…).'},
    {n:'Otimização',s:'melhora o código',c:'var(--c5)',q:'Dá para fazer mais barato?',err:'—',
     out:()=>h('div',{},h('div',{class:'lst'},h('div',{class:'ln'},h('span',{class:'n'},'antes'),'x = 2 * 8'),h('div',{class:'ln'},h('span',{class:'n'},'depois'),'x = 16')),h('p',{class:'mute'},'Exemplo: dobra de constantes. Na nossa linha não há o que otimizar.')),
     desc:'Reescreve o código mantendo o significado, só que mais rápido ou menor.'},
    {n:'Geração',s:'código final',c:'var(--c6)',q:'Qual a instrução da máquina alvo?',err:'—',
     out:()=>h('div',{},h('div',{class:'lst'},['bipush 2','iload_2   ; b','imul','iload_3   ; c','iadd','istore_1 ; a'].map((x,i)=>h('div',{class:'ln'},h('span',{class:'n'},i+1),x))),h('p',{class:'mute'},'Assembly da JVM (slots: args=0, a=1, b=2, c=3).')),
     desc:'Emite o código final. Erros de execução (divisão por zero, índice fora do vetor…) só aparecem rodando.'}];
  const pipe=$('#pipe'),out=$('#pipeOut'),track=$('#track'),fill=$('i',track),mark=$('b',track);
  let cur=0,timer=null;
  const els=stages.map((st,i)=>{const e=h('div',{class:'stage',role:'button',tabindex:0,onclick:()=>{stop();sel(i);},onkeydown:ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();stop();sel(i);}}},h('b',{},st.n),h('small',{},st.s));pipe.append(e);return e;});
  function sel(i){cur=i;const st=stages[i],pct=(i+0.5)/stages.length*100;
    fill.style.width=pct+'%';mark.style.left=pct+'%';mark.textContent=i+1;
    els.forEach((e,j)=>{e.classList.toggle('on',i===j);e.style.background=i===j?st.c:'';});
    out.replaceChildren(h('div',{class:'row'},
      h('div',{},h('h3',{},st.n),h('p',{html:st.desc}),h('p',{},h('b',{},'Pergunta: '),st.q),h('p',{},h('b',{},'Exemplo de erro: '),h('span',{html:st.err}))),
      h('div',{},h('div',{class:'lbl'},'saída desta fase para a = 2 * b + c'),st.out())));}
  function stop(){if(timer){clearInterval(timer);timer=null;$('#pipeGo').textContent='▶ ver a viagem';}}
  $('#pipeGo').onclick=()=>{if(timer){stop();return;}
    $('#pipeGo').textContent='⏸ pausar';sel(0);
    timer=setInterval(()=>{if(cur>=stages.length-1)stop();else sel(cur+1);},2400);};
  sel(0);
})();

/* =====================================================
   LÉXICO: scanner animado
   ===================================================== */
(function(){
  function scan(src){
    const steps=[],toks=[],types=new Array(src.length).fill(null);let i=0;
    const snap=(a,b,msg,kind)=>steps.push({src,types:[...types],look:[a,b],toks:[...toks],msg,kind:kind||''});
    snap(0,0,'O scanner começa no início do texto. Ele pula espaços e vai juntando letras em <b>tokens</b>.');
    while(i<src.length){
      if(/\s/.test(src[i])){i++;continue;}
      const st=i;let type;
      if(/[A-Za-z_]/.test(src[i])){while(i<src.length&&/\w/.test(src[i]))i++;type='id';}
      else if(/\d/.test(src[i])){while(i<src.length&&/\d/.test(src[i]))i++;
        if(i<src.length&&/[A-Za-z_]/.test(src[i])){let j=i;while(j<src.length&&/\w/.test(src[j]))j++;
          for(let k=st;k<j;k++)types[k]='err';
          snap(st,j,`<b>Erro léxico!</b> <code>${src.slice(st,j)}</code> começa como número mas continua com letras. Nenhum padrão de token reconhece isso. Por isso <code>1A</code> é erro <b>léxico</b> e não sintático.`,'bad');return steps;}
        type='num';}
      else if('+-*/=()<>;'.includes(src[i])){i++;type='op';}
      else{types[i]='err';snap(i,i+1,`<b>Erro léxico!</b> O caractere <code>${src[i]}</code> não pertence a nenhum token da linguagem.`,'bad');return steps;}
      const lex=src.slice(st,i);for(let k=st;k<i;k++)types[k]=type;toks.push({type,lex});
      snap(st,i,{id:`Letras seguidas formam um <b>identificador</b> (nome de variável): <code>${lex}</code>.`,num:`Dígitos seguidos formam um <b>número</b>: <code>${lex}</code>.`,op:`<code>${lex}</code> é um <b>símbolo</b> (operador/pontuação), vira um token sozinho.`}[type]);}
    snap(src.length,src.length,`Fim do texto: <b>${toks.length} tokens</b> prontos para o parser. ✔`,'good');
    return steps;}
  const stp=stepper(st=>{
    const chars=[...st.src].map((c,k)=>{
      let cl=st.types[k]||'';
      if(k>=st.look[0]&&k<st.look[1])cl+=' look';
      if(!st.types[k]&&k>=st.look[1])cl+=' ahead';
      return h('span',{class:cl},c===' '?' ':c);});
    return h('div',{},h('div',{class:'lbl'},'texto sendo lido (a lupa sobe nas letras atuais)'),h('div',{class:'scan'},chars),
      h('div',{class:'lbl'},'tokens produzidos'),h('div',{},st.toks.length?st.toks.map(t=>h('span',{class:'tk '+t.type},h('i',{},t.type),h('b',{},t.lex))):h('span',{class:'mute'},'—')),
      h('div',{class:'act '+st.kind,html:st.msg}));},{ms:900});
  $('#scW').append(stp.el);
  const run=()=>stp.set(scan($('#scIn').value));
  $('#scIn').addEventListener('input',run);
  document.querySelectorAll('[data-sc]').forEach(b=>b.onclick=()=>{$('#scIn').value=b.dataset.sc;run();});
  run();
  $('#quizFases').append(quiz([
    {q:'<code>i = 1A;</code>',o:['Léxico','Sintático','Semântico','Execução'],a:0,why:'nenhum padrão de token reconhece <code>1A</code>.'},
    {q:'<code>while (i &lt;= 5</code> &nbsp;(falta o <code>)</code>)',o:['Léxico','Sintático','Semântico','Execução'],a:1,why:'os tokens são válidos, mas a sequência viola a gramática.'},
    {q:'<code>int x = "a";</code>',o:['Léxico','Sintático','Semântico','Execução'],a:2,why:'a gramática está ok, mas os tipos não combinam.'},
    {q:'<code>#</code> solto no meio do código',o:['Léxico','Sintático','Semântico','Execução'],a:0,why:'caractere que nenhum token reconhece.'},
    {q:'<code>y = z + 1;</code> sem ter declarado <code>z</code>',o:['Léxico','Sintático','Semântico','Execução'],a:2,why:'verificar declarações é análise semântica (tabela de símbolos).'},
    {q:'<code>x = (a + b;</code>',o:['Léxico','Sintático','Semântico','Execução'],a:1,why:'parêntese não fechado: erro de gramática.'},
    {q:'<code>v[5] = 1;</code> com <code>float v[5]</code> em C',o:['Léxico','Sintático','Semântico','Execução'],a:3,why:'C não checa limites; é comportamento indefinido em tempo de execução.'},
    {q:'<code>x = 10 / 0;</code> com o divisor vindo do usuário',o:['Léxico','Sintático','Semântico','Execução'],a:3,why:'só dá para saber rodando: divisão por zero.'}]));
})();

/* =====================================================
   MEMÓRIA
   ===================================================== */
(function(){
  function steps(leak){
    const code=['int g = 7;','void f() {','  int x = 1;','  int *p = malloc(40);',leak?'  // esqueci o free(p)!':'  free(p);','}','int main() { f(); }'];
    const S=(line,msg,statics,frames,heap,kind)=>({code,line,msg,statics,frames,heap,kind:kind||''});
    const G=['g = 7'],M={name:'main',vars:[]};
    const out=[
      S(0,'Antes de qualquer função rodar, o compilador já reservou <code>g</code> na área <b>estática</b>. Ela fica ali até o programa acabar.',G,[],[]),
      S(6,'<code>main</code> começa: ganha um "prato" (quadro) na <b>pilha</b>.',G,[M],[]),
      S(6,'<code>main</code> chama <code>f()</code>: um novo prato é empilhado <b>em cima</b>.',G,[M,{name:'f',vars:[]}],[]),
      S(2,'<code>x</code> é variável local: mora no prato de <code>f</code>.',G,[M,{name:'f',vars:['x = 1']}],[]),
      S(3,'<code>malloc(40)</code> pede 40 bytes ao <b>heap</b>. A variável <code>p</code> (na pilha) guarda só o <b>endereço</b>; o bloco em si mora no heap.',G,[M,{name:'f',vars:['x = 1','p = 0x5a0']}],[{addr:'0x5a0',st:''}]),
      leak?S(4,'Nenhum <code>free</code>. O bloco continua ocupado.',G,[M,{name:'f',vars:['x = 1','p = 0x5a0']}],[{addr:'0x5a0',st:''}])
          :S(4,'<code>free(p)</code> devolve o bloco ao depósito.',G,[M,{name:'f',vars:['x = 1','p = 0x5a0']}],[{addr:'0x5a0',st:'gone'}]),
      leak?S(5,'<code>f</code> terminou: o prato saiu da pilha <b>sozinho</b> (<code>x</code> e <code>p</code> sumiram). Mas ninguém mais sabe o endereço <code>0x5a0</code>: o bloco ficou ocupado para sempre. Isso é um <b>vazamento de memória</b>.',G,[M],[{addr:'0x5a0',st:'orph'}],'bad')
          :S(5,'<code>f</code> terminou: o prato saiu da pilha sozinho. O heap está limpo. Tudo certo ✔',G,[M],[],'good')];
    return out;}
  const stp=stepper(st=>{
    const code=h('div',{class:'lst'},st.code.map((c,k)=>h('div',{class:'ln'+(k===st.line?' hl':'')},h('span',{class:'n'},k+1),c)));
    const stat=st.statics.map(x=>h('div',{class:'bx fx'},h('b',{},'estática'),x));
    const stack=st.frames.map(f=>h('div',{class:'bx fr'},h('b',{},'quadro de '+f.name+'()'),f.vars.length?f.vars.map(v=>h('div',{},v)):h('span',{class:'mute'},'(vazio)')));
    const heap=st.heap.map(b=>h('div',{class:'bx hp'+(b.st==='orph'?' orph':'')+(b.st==='gone'?' gone':'')},h('b',{},b.st==='orph'?'órfão: ninguém aponta aqui':b.st==='gone'?'liberado':'bloco alocado'),b.addr+' · 40 bytes'));
    return h('div',{},h('div',{class:'row'},h('div',{style:'flex:1 1 250px'},h('div',{class:'lbl'},'programa'),code),
      h('div',{style:'flex:2 1 420px'},h('div',{class:'lbl'},'memória'),h('div',{class:'mgrid'},
        h('div',{class:'mcol'},h('h4',{},'Estática'),h('div',{class:'in'},stat)),
        h('div',{class:'mcol stack'},h('h4',{},'Pilha (cresce p/ cima)'),h('div',{class:'in'},stack)),
        h('div',{class:'mcol'},h('h4',{},'Heap'),h('div',{class:'in'},heap))))),
      h('div',{class:'act '+st.kind,html:st.msg}));},{ms:2200});
  $('#mvW').append(stp.el);
  seg($('#mvSeg'),[['ok','com free (certo)'],['leak','esqueci o free (vazamento)']],'ok',k=>stp.set(steps(k==='leak')));

  const blocks=[
    {n:'Não usado',s:'endereço 0',cls:'gap',d:'Endereço 0 fica reservado (acessar = falha de segmentação).'},
    {n:'Código',s:'instruções do programa',d:'O programa compilado.'},
    {n:'Dados estáticos',s:'globais, constantes, <code>static</code>',who:'o <b>compilador</b>',when:'só no <b>fim do programa</b>',ex:'<code>int g;</code>, <code>static int x;</code>'},
    {n:'Heap  ↓',s:'alocação dinâmica',who:'o <b>programador</b> (<code>malloc</code>/<code>new</code>)',when:'<code>free</code> (ou coletor de lixo)',ex:'<code>malloc(40)</code>, <code>new Pessoa()</code>'},
    {n:'Pilha  ↑',s:'registros de ativação',who:'a <b>chamada da função</b>',when:'quando a função <b>retorna</b> (automático)',ex:'<code>int x;</code> local, parâmetros'}];
  const box=$('#mem'),info=$('#memInfo');
  const bs=blocks.map((b,i)=>{const e=h('button',{class:b.cls||'',onclick:()=>sel(i)},h('b',{},b.n),h('small',{html:b.s}));box.append(e);return e;});
  function sel(i){const b=blocks[i];bs.forEach((e,j)=>e.classList.toggle('on',i===j));
    info.replaceChildren(h('h3',{},b.n.replace(/[↑↓]/g,'').trim()),
      b.who?h('div',{class:'kv'},h('b',{},'Quem aloca'),h('span',{html:b.who}),h('b',{},'Quando libera'),h('span',{html:b.when}),h('b',{},'Exemplo'),h('span',{html:b.ex})):h('p',{html:b.d}),
      h('div',{class:'tip'},'Heap e pilha crescem <b>um em direção ao outro</b>. Se se encontrarem, acabou a memória.'));}
  sel(3);
  $('#quizMem').append(quiz([
    {q:'<code>int x;</code> declarado dentro de uma função',o:['Estática','Pilha','Heap'],a:1,why:'a chamada aloca, o retorno libera.'},
    {q:'<code>malloc(40)</code>',o:['Estática','Pilha','Heap'],a:2,why:'você aloca e você libera (<code>free</code>).'},
    {q:'<code>int g;</code> global',o:['Estática','Pilha','Heap'],a:0,why:'o compilador aloca; some só no fim do programa.'},
    {q:'<code>static int n;</code> dentro de função',o:['Estática','Pilha','Heap'],a:0,why:'escopo <b>local</b>, vida <b>estática</b>: o valor persiste entre chamadas.'},
    {q:'parâmetro <code>int n</code> de uma função',o:['Estática','Pilha','Heap'],a:1,why:'fica no registro de ativação.'},
    {q:'<code>new Pessoa()</code> em Java',o:['Estática','Pilha','Heap'],a:2,why:'objetos Java vivem no heap; a variável local guarda só a referência.'}]));
})();

/* =====================================================
   JAVA
   ===================================================== */
(function(){
  $('#quizVin').append(quiz([
    {q:'método <code>private</code>',o:['Estático','Dinâmico'],a:0,why:'não pode ser sobrescrito: decidido na compilação.'},
    {q:'método sobrescrito, chamado por uma variável do tipo da superclasse',o:['Estático','Dinâmico'],a:1,why:'depende do objeto <b>real</b>, resolvido pela vtable.'},
    {q:'método <code>static</code>',o:['Estático','Dinâmico'],a:0,why:'pertence à classe, não ao objeto.'},
    {q:'sobrecarga (mesmo nome, parâmetros diferentes)',o:['Estático','Dinâmico'],a:0,why:'o compilador escolhe pelos tipos declarados dos argumentos.'},
    {q:'método <code>final</code>',o:['Estático','Dinâmico'],a:0,why:'não pode ser sobrescrito.'}]));
  const scen={
    mexe:{code:'void mexe(Pessoa p) { p.idade = 30; }\nPessoa joao = new Pessoa(20);\nmexe(joao);',
      st:[{t:'<b>Antes da chamada:</b> <code>joao</code> é o cartão com o endereço do objeto.',v:[['joao',0]],o:[[0,20]]},
          {t:'<b>Dentro de <code>mexe</code>:</b> <code>p</code> é uma <b>fotocópia do cartão</b>, aponta para o <b>mesmo</b> objeto. <code>p.idade = 30</code> mexe <b>dentro</b> do objeto.',v:[['joao',0],['p',0]],o:[[0,30,1]]},
          {t:'<b>Depois:</b> a cópia <code>p</code> some. <code>joao</code> vê <b>30</b> ✔ (o objeto foi mexido por dentro).',v:[['joao',0]],o:[[0,30,1]]}]},
    troca:{code:'void troca(Pessoa p) { p = new Pessoa(99); }\nPessoa joao = new Pessoa(20);\ntroca(joao);',
      st:[{t:'<b>Antes da chamada:</b> <code>joao</code> aponta para o objeto.',v:[['joao',0]],o:[[0,20]]},
          {t:'<b>Dentro de <code>troca</code>:</b> <code>p = new Pessoa(99)</code> <b>rabisca a cópia</b> para outro endereço. <code>joao</code> continua apontando para o antigo.',v:[['joao',0],['p',1]],o:[[0,20],[1,99,1]]},
          {t:'<b>Depois:</b> <code>joao</code> ainda vê <b>20</b> ✘ (trocar o parâmetro não afeta o chamador). O objeto 99 vira lixo.',v:[['joao',0]],o:[[0,20],[1,99,2]]}]}};
  const stp=stepper(st=>{
    const svg=s('svg',{viewBox:'0 0 460 150',width:460});
    svg.append(s('defs',{},s('marker',{id:'ar',viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,orient:'auto'},s('path',{d:'M0 0L10 5L0 10z',style:'fill:var(--acc)'}))));
    const vy=i=>26+i*50;
    st.v.forEach(([nm,to],i)=>{svg.append(s('g',{class:'nd'},s('rect',{x:20,y:vy(i)-16,width:80,height:32,rx:8}),s('text',{x:60,y:vy(i)},nm)));
      const oy=26+to*68;svg.append(s('line',{x1:100,y1:vy(i),x2:318,y2:oy+(i%2?6:-6),style:'stroke:var(--acc);stroke-width:2','marker-end':'url(#ar)'}));});
    st.o.forEach(([id,idade,flag])=>{const y=26+id*68;
      svg.append(s('g',{class:'nd'+(flag===2?' dead':flag===1?' mark':'')},s('rect',{x:320,y:y-22,width:120,height:44,rx:8}),s('text',{x:380,y:y-7},'Pessoa'),s('text',{x:380,y:y+10},'idade = '+idade)));});
    return h('div',{},h('div',{class:'svgwrap'},svg),h('div',{class:'act',html:st.t}));},{ms:2400});
  const pre=h('pre');$('#jv').append(pre,stp.el);
  seg($('#jvSeg'),[['mexe','mexer dentro do objeto'],['troca','trocar o parâmetro']],'mexe',k=>{pre.textContent=scen[k].code;stp.set(scen[k].st);});
})();

/* =====================================================
   PARSING LL / LR com árvore crescendo
   ===================================================== */
(function(){
  const cols=['id','+','*','(',')','$'];
  const LR={rules:[null,['E',3,'E → E + T'],['E',1,'E → T'],['T',3,'T → T * F'],['T',1,'T → F'],['F',3,'F → ( E )'],['F',1,'F → id']],
    act:{0:{id:'s5','(':'s4'},1:{'+':'s6',$:'acc'},2:{'+':'r2','*':'s7',')':'r2',$:'r2'},3:{'+':'r4','*':'r4',')':'r4',$:'r4'},4:{id:'s5','(':'s4'},
      5:{'+':'r6','*':'r6',')':'r6',$:'r6'},6:{id:'s5','(':'s4'},7:{id:'s5','(':'s4'},8:{'+':'s6',')':'s11'},9:{'+':'r1','*':'s7',')':'r1',$:'r1'},
      10:{'+':'r3','*':'r3',')':'r3',$:'r3'},11:{'+':'r5','*':'r5',')':'r5',$:'r5'}},
    go:{0:{E:1,T:2,F:3},4:{E:8,T:2,F:3},6:{T:9,F:3},7:{F:10}}};
  const LL={nts:['E',"E'",'T',"T'",'F'],
    tab:{E:{id:['T',"E'"],'(':['T',"E'"]},"E'":{'+':['+','T',"E'"],')':[],$:[]},T:{id:['F',"T'"],'(':['F',"T'"]},"T'":{'+':[],'*':['*','F',"T'"],')':[],$:[]},F:{id:['id'],'(':['(','E',')']}}};
  const pr=(X,r)=>`${X} → ${r.length?r.join(' '):'ε'}`;
  function toks(src){
    const t=src.match(/id|[+*()]|\S/g)||[];
    return{t:[...t,'$'],bad:t.find(x=>!['id','+','*','(',')'].includes(x))};}
  function runLR(tk){
    const stack=[{sym:'',st:0,tree:null}],steps=[];let i=0;
    for(let n=0;n<200;n++){
      const top=stack[stack.length-1].st,a=tk[i],ac=(LR.act[top]||{})[a];
      const fo=stack.slice(1).map(x=>cloneTree(x.tree));
      if(ac&&ac[0]==='r'){const len=LR.rules[+ac.slice(1)][1];fo.slice(-len).forEach(t=>t.cls=(t.cls||'')+' cur');}
      const base={stack:stack.map(x=>({sym:x.sym,st:x.st})),rest:tk.slice(i),hl:[top,a],forest:fo};
      if(!ac){steps.push({...base,msg:`Estado ${top} lendo <code>${a}</code>: célula vazia da tabela ⇒ <b>erro de sintaxe</b>.`,kind:'bad'});return steps;}
      if(ac==='acc'){steps.push({...base,msg:'<b>Aceito!</b> Sobrou uma árvore só, com <code>E</code> na raiz: a entrada pertence à linguagem. ✔',kind:'good'});return steps;}
      if(ac[0]==='s'){const ns=+ac.slice(1);
        steps.push({...base,msg:`<b>Shift ${ns}</b>: empilha a peça <code>${a}</code> e vai ao estado ${ns}.`});
        stack.push({sym:a,st:ns,tree:{label:a,kids:[],cls:'term'}});i++;}
      else{const[r,len,txt]=LR.rules[+ac.slice(1)];
        steps.push({...base,msg:`<b>Reduce ${ac.slice(1)}</b> (<code>${txt}</code>): as ${len} peça(s) em destaque formam o lado direito da regra ⇒ junta numa peça só, <code>${r}</code>.`});
        const popped=stack.splice(stack.length-len,len),back=stack[stack.length-1].st;
        stack.push({sym:r,st:LR.go[back][r],tree:{label:r,kids:popped.map(x=>x.tree)}});}}
    return steps;}
  function runLL(tk){
    const root={label:'E',kids:[],exp:false};
    const stack=[{sym:'$'},{sym:'E',node:root}],steps=[];let i=0;
    const isNT=l=>LL.nts.includes(l);
    function snapTree(){
      (function mark(n){n.cls=n.matched?'term':(isNT(n.label)&&!n.exp?'pend':'');n.kids.forEach(mark);})(root);
      const top=stack[stack.length-1];if(top.node)top.node.cls=(top.node.cls||'')+' cur';
      return[cloneTree(root)];}
    for(let n=0;n<200;n++){
      const X=stack[stack.length-1],a=tk[i];
      const base={stack:[...stack].reverse().map(x=>x.sym),rest:tk.slice(i),hl:[isNT(X.sym)?X.sym:null,a],forest:snapTree()};
      if(X.sym==='$'&&a==='$'){steps.push({...base,hl:[null,null],msg:'<b>Aceito!</b> Pilha e entrada acabaram juntas e a árvore está completa. ✔',kind:'good'});return steps;}
      if(!isNT(X.sym)){
        if(X.sym===a){steps.push({...base,hl:[null,null],msg:`<b>Casa</b>: o topo <code>${a}</code> é igual à entrada. Desempilha e avança na entrada.`});X.node.matched=true;stack.pop();i++;continue;}
        steps.push({...base,hl:[null,null],msg:`Topo <code>${X.sym}</code> ≠ entrada <code>${a}</code> ⇒ <b>erro de sintaxe</b>.`,kind:'bad'});return steps;}
      const p=LL.tab[X.sym][a];
      if(!p){steps.push({...base,msg:`Tabela M[${X.sym}, ${a}] vazia ⇒ <b>erro de sintaxe</b>.`,kind:'bad'});return steps;}
      steps.push({...base,msg:`<b>Expande</b> M[${X.sym}, ${a}] = <code>${pr(X.sym,p)}</code>: o nó amarelo ganha filhos. Os símbolos entram na pilha de trás para frente (o primeiro fica no topo).`});
      stack.pop();X.node.exp=true;
      if(!p.length)X.node.kids=[{label:'ε',kids:[],matched:true,exp:true}];
      else{X.node.kids=p.map(sym=>({label:sym,kids:[],exp:false}));[...X.node.kids].reverse().forEach(nd=>stack.push({sym:nd.label,node:nd}));}}
    return steps;}
  function grid(head,rows,hl){
    return h('div',{class:'tbl'},h('table',{class:'ptab'},h('tr',{},h('th',{}),head.map(c=>h('th',{},c))),
      rows.map(([rn,cells])=>h('tr',{},h('th',{},rn),cells.map((c,j)=>h('td',{class:(c===''?'empty ':'')+(hl&&hl[0]===rn&&hl[1]===head[j]?'hl':'')},c||'·'))))));}
  const lrTable=hl=>grid([...cols,'E','T','F'],Object.keys(LR.act).map(Number).map(st=>[st,[...cols.map(c=>(LR.act[st]||{})[c]||''),...['E','T','F'].map(n=>(LR.go[st]||{})[n]??'')]]),hl);
  const llTable=hl=>grid(cols,LL.nts.map(X=>[X,cols.map(c=>{const p=LL.tab[X][c];return p?pr(X,p).replace(X+' → ',''):'';})]),hl);
  let mode='lr';
  const stp=stepper(st=>{
    $('#pTab').replaceChildren(h('div',{class:'lbl'},mode==='lr'?'Tabela SLR (ações | desvios)':'Tabela LL(1) M[X, a]'),mode==='lr'?lrTable(st.hl):llTable(st.hl));
    const last=st.stack.length-1;
    const stackEls=mode==='lr'
      ?st.stack.map((x,k)=>[x.sym?h('span',{class:'cell nt'+(k===last?' pop':'')},x.sym):null,h('span',{class:'cell st'+(k===last?' pop':'')},x.st)])
      :st.stack.map((x,k)=>h('span',{class:'cell '+(LL.nts.includes(x)?'nt':'')+(k===0?' pop':'')},x));
    return h('div',{},
      h('div',{class:'row'},
        h('div',{},h('div',{class:'lbl'},mode==='lr'?'pilha (estado · símbolo · estado …)':'pilha (topo à esquerda)'),h('div',{class:'stk'},stackEls),
          h('div',{class:'lbl'},'entrada restante'),h('div',{class:'stk'},st.rest.map(t=>h('span',{class:'cell'},t)))),
        h('div',{class:'act '+(st.kind||''),html:st.msg,style:'margin-top:0'})),
      h('div',{class:'lbl'},mode==='lr'?'peças já montadas (cada reduce junta peças numa árvore maior)':'árvore de derivação (amarelo = ainda por expandir, azul = casado)'),
      h('div',{class:'forest'},st.forest.length?st.forest.map(t=>h('div',{},treeSVG(t,{vh:54,minU:44,maxW:560}))):h('span',{class:'mute'},'nenhuma peça ainda: só vamos empilhar (shift).')));},{ms:1400});
  $('#pStep').append(stp.el);
  function gram(){
    $('#pGram').replaceChildren(h('div',{class:'lbl'},'Gramática'),
      h('pre',{},mode==='lr'?'1  E → E + T\n2  E → T\n3  T → T * F\n4  T → F\n5  F → ( E )\n6  F → id':"E  → T E'\nE' → + T E' | ε\nT  → F T'\nT' → * F T' | ε\nF  → ( E ) | id"),
      h('p',{class:'mute'},mode==='lr'?'bottom-up: empilha (shift) e reduz.':'top-down: já sem recursão à esquerda.'));}
  function run(){
    const {t,bad}=toks($('#pIn').value);
    if(bad){stp.set([{stack:mode==='lr'?[{sym:'',st:0}]:['$','E'],rest:t,hl:[null,null],forest:[],msg:`Símbolo inválido: <code>${bad}</code>. Use apenas id + * ( ).`,kind:'bad'}]);return;}
    stp.set(mode==='lr'?runLR(t):runLL(t));}
  $('#pIn').addEventListener('input',run);
  $('#pEx1').onclick=()=>{$('#pIn').value='( id + id ) * id';run();};
  $('#pEx2').onclick=()=>{$('#pIn').value='id + * id';run();};
  seg($('#pSeg'),[['lr','LR (bottom-up, monta o quebra-cabeça)'],['ll','LL(1) (top-down, divide a foto)']],'lr',m=>{mode=m;gram();run();});
})();

/* =====================================================
   AUTOTESTE
   ===================================================== */
(function(){
  const auto=[
    ['Por que <code>1A</code> é erro léxico e não sintático?','nenhum padrão de token o reconhece.'],
    ['Dê um exemplo de erro que o compilador Java não detecta, mas a JVM sim.','divisão por zero, índice fora do vetor, referência nula.'],
    ['Em Java, por que <code>swap(int a, int b)</code> não funciona?','passagem por valor copia os inteiros.'],
    ['Qual a diferença entre <code>static int x</code> em uma função e uma variável local normal?','mesmo escopo local, mas vida <b>estática</b> (o valor persiste entre chamadas).'],
    ['Em SLR, por que <code>T → int.</code> só reduz na coluna <code>id</code>?','FOLLOW(T) = {id}.'],
    ['Por que <code>L → L , T id</code> impede uma tabela LL(1)?','recursão à esquerda gera laço infinito no top-down.'],
    ['Converta <code>(a + b) * c</code> para pós-fixa.','<code>a b + c *</code>']];
  $('#auto').append(auto.map(([q,a],i)=>h('details',{class:'rv'},h('summary',{html:`${i+1}. ${q}`}),h('p',{html:a}))));
})();

