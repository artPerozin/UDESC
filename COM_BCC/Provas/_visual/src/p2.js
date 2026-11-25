/* =====================================================
   COMECE AQUI: quatro caminhos
   ===================================================== */
(function(){
  const go=id=>{location.hash=id;};
  const e=parseStmt('1 + 2 * 3');
  const cards=[
    {t:'Calcular o valor',s:'interpretador · atributos',to:'atributos',v:()=>h('div',{class:'mono',style:'font-size:1.8rem;font-weight:700'},'7')},
    {t:'Montar a árvore',s:'AST / DAG',to:'arvores',v:()=>treeSVG(toTree(e),{vh:50,minU:44,maxW:200})},
    {t:'Checar tipos',s:'análise semântica',to:'arvores',v:()=>treeSVG(typeTree(e,{},[]),{vh:50,minU:44,maxW:200})},
    {t:'Gerar código',s:'3 endereços',to:'arvores',v:()=>h('div',{class:'lst'},genTAC(e,false).code.map((x,i)=>h('div',{class:'ln'},h('span',{class:'n'},i+1),x)))}];
  $('#paths').append(cards.map(c=>h('button',{class:'pcard',onclick:()=>go(c.to)},h('h3',{},c.t),h('div',{class:'mute'},c.s),h('div',{style:'margin:8px 0;min-height:60px'},c.v()),h('span',{class:'go'},'ver como funciona →'))));
  $('#paths').append(h('button',{class:'pcard',onclick:()=>go('backpatching')},h('h3',{},'Condições e laços'),h('div',{class:'mute'},'backpatching'),h('div',{style:'margin:8px 0;min-height:60px'},h('div',{class:'lst'},h('div',{class:'ln'},h('span',{class:'n'},100),'if a < b goto ',h('span',{class:'chip hole'},'_')),h('div',{class:'ln'},h('span',{class:'n'},101),'goto ',h('span',{class:'chip hole'},'_')))),h('span',{class:'go'},'ver como funciona →')));
  $('#paths').append(h('button',{class:'pcard',onclick:()=>go('execucao')},h('h3',{},'Rodar de verdade'),h('div',{class:'mute'},'pilha de chamadas e lixo'),h('div',{style:'margin:8px 0;min-height:60px'},h('div',{class:'frames'},h('div',{class:'fr',style:'border-color:var(--c1);animation:none'},'fat(3)'),h('div',{class:'fr',style:'border-color:var(--c2);animation:none'},'fat(2)'))),h('span',{class:'go'},'ver como funciona →')));
})();

/* =====================================================
   ATRIBUTOS
   ===================================================== */
(function(){
  /* diagrama S × L */
  (function(){
    const svg=s('svg',{viewBox:'0 0 520 230',width:520,role:'img','aria-label':'fluxo de atributos'});
    const mkr=(id,c)=>s('marker',{id,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,orient:'auto'},s('path',{d:'M0 0L10 5L0 10z',style:'fill:'+c}));
    svg.append(s('defs',{},mkr('mg','var(--ok)'),mkr('mb','var(--acc)'),mkr('mr','var(--bad)')));
    const nd=(x,y,t)=>s('g',{class:'nd'},s('rect',{x:x-26,y:y-16,width:52,height:32,rx:8}),s('text',{x,y},t));
    const ln=(d,c,m,dash)=>s('path',{d,style:`stroke:${c};stroke-width:2.4;fill:none${dash?';stroke-dasharray:6 4':''}`,'marker-end':`url(#${m})`});
    const tx=(x,y,t,c,a)=>s('text',{x,y,style:`fill:${c};font-size:11.5px;font-weight:600;text-anchor:${a||'middle'}`},t);
    svg.append(ln('M110 170 L240 50','var(--ok)','mg'),ln('M260 170 L260 52','var(--ok)','mg'),ln('M410 170 L282 50','var(--ok)','mg'),
      ln('M290 36 Q 470 40 435 152','var(--acc)','mb'),
      ln('M138 196 Q 185 228 234 198','var(--acc)','mb'),
      ln('M388 198 Q 260 244 132 200','var(--bad)','mr',true),
      nd(260,34,'A'),nd(110,186,'B'),nd(260,186,'C'),nd(410,186,'D'),
      tx(120,100,'sintetizado ↑','var(--ok)'),tx(470,100,'herdado do pai ↓','var(--acc)','start'),
      tx(185,226,'→ irmão à esquerda','var(--acc)'),tx(330,243,'✗ vindo da direita: proibido na L','var(--bad)'));
    svg.setAttribute('viewBox','0 0 540 250');svg.setAttribute('width',540);
    $('#slSvg').append(svg);})();

  function derive(src){
    const toks=src.match(/\d+|[+*()]|\S/g)||[];
    if(!toks.length)throw new Error('digite uma expressão');
    const bad=toks.find(t=>!/^(\d+|[+*()])$/.test(t));if(bad)throw new Error(`símbolo não permitido: "${bad}"`);
    let p=0;const peek=()=>toks[p];
    const N=(l,k,rule)=>({label:l,kids:k,rule,nt:true});
    const term=(l,sub)=>({label:l,kids:[],term:true,sub});
    function F(){
      if(peek()==='('){p++;const e=E();if(peek()!==')')throw new Error('falta ")"');p++;return N('F',[term('('),e,term(')')],'F → ( E )');}
      if(/^\d+$/.test(peek()||'')){const v=toks[p++];return N('F',[term(v,'lexval')],'F → const');}
      throw new Error(peek()?`não esperava "${peek()}"`:'expressão incompleta');}
    function T(){let n=N('T',[F()],'T → F');while(peek()==='*'){p++;n=N('T',[n,term('*'),F()],'T → T * F');}return n;}
    function E(){let n=N('E',[T()],'E → T');while(peek()==='+'){p++;n=N('E',[n,term('+'),T()],'E → E + T');}return n;}
    const r=N('S',[E()],'S → E');if(p<toks.length)throw new Error(`sobrou "${toks[p]}"`);
    const order=[];
    (function ev(n){n.kids.forEach(ev);if(!n.nt)return;
      const k=n.kids,v=i=>k[i].val;
      if(n.rule==='F → const')n.val=+k[0].label,n.expl=`F.val = const.lexval = ${n.val}`;
      else if(n.rule==='F → ( E )')n.val=v(1),n.expl=`F.val = E.val = ${n.val}`;
      else if(n.rule==='T → F'||n.rule==='E → T')n.val=v(0),n.expl=`${n.label}.val = ${k[0].label}.val = ${n.val}`;
      else if(n.rule==='T → T * F')n.val=v(0)*v(2),n.expl=`T.val = T1.val * F.val = ${v(0)} * ${v(2)} = ${n.val}`;
      else if(n.rule==='E → E + T')n.val=v(0)+v(2),n.expl=`E.val = E1.val + T.val = ${v(0)} + ${v(2)} = ${n.val}`;
      else n.val=v(0),n.expl=`imprimir(E.val) ⇒ imprime ${n.val}`;
      order.push(n);})(r);
    order.root=r;return order;}
  const stp=stepper((n,i,all)=>{
    const done=new Set(all.slice(0,i+1)),root=all.root;
    const svg=treeSVG(root,{vh:70,cls:x=>x===n?'cur':(x.nt&&!done.has(x)?'dim':''),
      annCls:x=>x===n?'newann':'',
      sub:x=>x.term?(x.sub||null):done.has(x)?(x===root?'imprime '+x.val:'val='+x.val):null});
    return h('div',{},h('div',{class:'svgwrap'},svg),
      h('div',{class:'act'},h('b',{},n.rule+'    '),h('span',{class:'mono'},'{ '+n.expl+' }'),h('div',{class:'mute',style:'margin-top:4px'},'O nó destacado acabou de ser calculado usando só os valores dos filhos (já prontos).')));},{ms:1400});
  $('#aW').append(stp.el);
  function run(){try{const o=derive($('#aIn').value);$('#aErr').textContent='';stp.set(o);}catch(e){$('#aErr').textContent='⚠ '+e.message;stp.set([]);}}
  $('#aIn').addEventListener('input',run);run();

  $('#quizSL').append(quiz([
    {q:'<code>E → E1 + T &nbsp;{ E.val = E1.val + T.val }</code>',o:['S-atribuída','L-atribuída (não S)','Nenhuma'],a:0,why:'só atributo sintetizado (vem dos filhos).'},
    {q:'<code>A → B C &nbsp;{ C.h = B.v }</code> &nbsp;(<code>C.h</code> é herdado)',o:['S-atribuída','L-atribuída (não S)','Nenhuma'],a:1,why:'o herdado de <code>C</code> depende do irmão à <b>esquerda</b> (B): permitido, mas já não é S.'},
    {q:'<code>A → B C &nbsp;{ B.h = C.v }</code> &nbsp;(<code>B.h</code> é herdado)',o:['S-atribuída','L-atribuída (não S)','Nenhuma'],a:2,why:'o herdado de <code>B</code> depende de <code>C</code>, à <b>direita</b>: informação indo da direita para a esquerda não é L.'},
    {q:'<code>A → B C &nbsp;{ C.h = A.h }</code> &nbsp;(ambos herdados)',o:['S-atribuída','L-atribuída (não S)','Nenhuma'],a:1,why:'herdado do <b>pai</b> é permitido na L-atribuída.'}]));

  function tdRows(src){
    const toks=src.match(/\d+|[+*]|\S/g)||[];
    const terms=[[]];let expect='num';
    toks.forEach(x=>{
      if(expect==='num'){if(!/^\d+$/.test(x))throw new Error(`esperava um número, veio "${x}"`);terms[terms.length-1].push(+x);expect='op';}
      else if(x==='*')expect='num';else if(x==='+'){terms.push([]);expect='num';}
      else throw new Error(`esperava + ou *, veio "${x}"`);});
    if(!toks.length||expect==='num')throw new Error('expressão incompleta');
    const rows=[],R=(r,c,e)=>rows.push([r,c,e]),P=k=>k?`T'${k}`:"T'",Q=k=>k?`E'${k}`:"E'";
    function term(fs,inner){
      const sfx=inner?' (T interno)':'';
      R(`T → F T'`+sfx,`F.val = ${fs[0]} ; T'.h = F.val = ${fs[0]}`,`O primeiro número do termo abre o subtotal: <b>${fs[0]}</b>.`);
      let acc=fs[0];
      for(let k=1;k<fs.length;k++){const nv=acc*fs[k];
        R(`${P(k-1)} → * F ${P(k)}`,`${P(k)}.h = ${P(k-1)}.h * F.val = ${acc} * ${fs[k]} = ${nv}`,`O <code>*</code> multiplica o subtotal herdado: <b>${nv}</b>.`);acc=nv;}
      const l=P(fs.length-1);
      R(`${l} → ε`,`${l}.s = ${l}.h = ${acc}  ⇒ sobe por todos os T' ⇒ T.val = ${acc}`,`Acabou a multiplicação: o ${acc} sobe (sintetizado) até o <code>T</code>.`);
      return acc;}
    let val=term(terms[0],false);
    R(`E → T E'`,`E'.h = T.val = ${val}`,`O primeiro termo (${val}) é entregue (herdado) para <code>E'</code> continuar a soma.`);
    for(let k=1;k<terms.length;k++){
      R(`${Q(k-1)} → + T ${Q(k)}`,`entra no <code>+</code>: calcular o <code>T</code> seguinte (${terms[k].join(' * ')}) antes de somar`,`Antes de somar, precisa saber quanto vale o <code>T</code> da direita.`);
      const tv=term(terms[k],true),nv=val+tv;
      R(`${Q(k)}.h`,`${Q(k)}.h = ${Q(k-1)}.h + T.val = ${val} + ${tv} = ${nv}`,`Soma: subtotal herdado (${val}) + T (${tv}) = <b>${nv}</b>.`);val=nv;}
    const last=Q(terms.length-1);
    R(`${last} → ε`,`${last}.s = ${last}.h = ${val}`,`Acabou a entrada: o ${val} vira resultado.`);
    R(`E'.s e E.val`,`E'.s = ${last}.s = ${val}  ⇒  E.val = ${val}`,`O resultado sobe até a raiz: <b>${val}</b> ✔`);
    return rows;}
  const tdS=stepper((st,i,all)=>h('div',{},
    h('div',{class:'lst'},all.slice(0,i+1).map((r,k)=>h('div',{class:'ln'+(k===i?' hl enter':'')},h('span',{class:'n'},k+1),h('b',{},r[0]),h('span',{class:'mono',html:'→ '+r[1]})))),
    h('div',{class:'act',html:st[2]})),{ms:1700});
  $('#tdW').append(tdS.el);
  function runTd(){try{tdS.set(tdRows($('#tdIn').value));$('#tdErr').textContent='';}catch(e){$('#tdErr').textContent='⚠ '+e.message;tdS.set([]);}}
  $('#tdIn').addEventListener('input',runTd);$('#tdQ2').onclick=()=>{$('#tdIn').value='2 + 3 * 4 * 2';runTd();};runTd();
})();

/* =====================================================
   AST / DAG / 3 ENDEREÇOS / TIPOS
   ===================================================== */
(function(){
  let view='ast',ctx=null;
  const inp=$('#tIn'),chk=$('#tDag'),main=$('#tMain');
  const stp=stepper((k)=>{
    const {ast,owner,code}=ctx,cur=owner[k];
    let svgEl;
    if(view==='ast'){
      svgEl=treeSVG(toTree(ast),{
        cls:n=>{const a=n.ast;return a===cur?'cur':(a.t==='bin'&&a._line>k?'dim':(a._reuse?'shared':''));},
        sub:n=>{const a=n.ast;return a.t==='bin'&&a._tmp!=null&&a._line<=k?a._tmp:null;},
        annCls:n=>n.ast===cur?'newann':''});
    }else{
      svgEl=dagSVG(ast,{show:n=>n.ast._line<=k,cur:n=>n.ast===cur,dim:n=>n.ast.t==='bin'&&n.ast._line>k}).svg;}
    const explain=cur.t==='asg'?`<code>${code[k]}</code>: por fim, copia o resultado para a variável <code>${cur.name}</code>.`
      :`<code>${code[k]}</code>: o operador <b>${cur.op}</b> gera <b>um</b> temporário novo e <b>uma</b> instrução (o nó destacado).`;
    return h('div',{class:'row'},
      h('div',{style:'flex:1.5 1 360px'},h('div',{class:'svgwrap'},svgEl),h('div',{class:'act',html:explain})),
      h('div',{style:'flex:1 1 240px'},h('div',{class:'lbl'},'código de 3 endereços (até aqui)'),
        h('div',{class:'lst'},code.slice(0,k+1).map((x,i)=>h('div',{class:'ln'+(i===k?' hl enter':'')},h('span',{class:'n'},i+1),x)))));},{ms:1300});
  function render(start){
    const src=inp.value;let ast;
    const pf=$('#tPost');
    try{ast=parseStmt(src);}catch(e){stp.stop();main.replaceChildren(h('div',{class:'err'},'⚠ '+e.message));pf.textContent='';return;}
    pf.textContent=post(ast).join(' ');
    if(view==='tipos'){
      stp.stop();
      const env=parseEnv($('#tEnv').value),ms=[],t=typeTree(ast,env,ms);
      if(!ms.length)ms.push(['ok','tipos compatíveis, nada a corrigir ✔']);
      main.replaceChildren(h('div',{class:'svgwrap'},treeSVG(t,{cls:n=>n.cls==='coerce'?'coerce':''})),
        h('p',{class:'mute'},'Em azul: o tipo de cada nó. Em laranja: coerção que o compilador insere sozinho.'),
        ms.map(([k,x])=>h('div',{},h('span',{class:'chip '+k},k==='bad'?'erro':k==='warn'?'coerção':'ok'),' '+x)));
      return;}
    const g=genTAC(ast,chk.checked);ctx={ast,...g};
    if(!g.code.length){stp.stop();main.replaceChildren(h('div',{class:'svgwrap'},treeSVG(toTree(ast))),h('p',{class:'mute'},'Sem operadores: nada para gerar.'));return;}
    if(!main.contains(stp.el))main.replaceChildren(stp.el);
    stp.set(g.code.map((_,i)=>i),start===0?0:'end');}
  seg($('#tSeg'),[['ast','AST'],['dag','DAG'],['tipos','Tipos']],'ast',v=>{view=v;if(v==='dag')chk.checked=true;render(0);});
  inp.addEventListener('input',()=>render());chk.addEventListener('change',()=>render(0));$('#tEnv').addEventListener('input',()=>render());
  document.querySelectorAll('[data-ex]').forEach(b=>b.onclick=()=>{inp.value=b.dataset.ex;
    if(b.dataset.ex.startsWith('x ='))chk.checked=true;render(0);});

  const pats={
    v1:{lines:[['','n = 1',''],['','f = 1',''],['L1:','if n < 10 goto L2','teste'],['','goto L3','saida'],['L2:','f = f * n','corpo'],['','n = n + 1','corpo'],['','goto L1','volta'],['L3:','','']],
      note:'Versão 1: dois desvios (um para entrar no corpo, outro para sair).'},
    v2:{lines:[['','n = 1',''],['','f = 1',''],['L1:','if n >= 10 goto L3','teste'],['','f = f * n','corpo'],['','n = n + 1','corpo'],['','goto L1','volta'],['L3:','','']],
      note:'Versão 2: teste <b>invertido</b>, um desvio a menos (mais comum em compiladores reais).'}};
  const rc={teste:['var(--c1)','teste'],saida:['var(--c3)','desvio de saída'],corpo:['var(--c4)','corpo'],volta:['var(--c2)','volta ao teste']};
  seg($('#wSeg'),[['v1','dois desvios'],['v2','teste invertido']],'v1',k=>{
    const p=pats[k];$('#wW').replaceChildren(h('div',{class:'lst'},p.lines.map(([l,c,r])=>h('div',{class:'ln'},h('span',{class:'n'},l),c||'',r?h('span',{class:'role',style:`background:${rc[r][0]}`},rc[r][1]):null))),h('p',{class:'mute',html:p.note}));});
  render(0);
})();

/* =====================================================
   PILHA fat(3) e GC
   ===================================================== */
(function(){
  let d=0;
  const colors=['var(--mute)','var(--c1)','var(--c2)','var(--c3)'];
  function cells(d){
    const out=[{a:1000,t:'ebp salvo (main)',o:0},{a:996,t:'x',o:0}];let a=992,prev=1000;
    for(let i=1;i<=d;i++){const n=4-i;
      out.push({a,t:`n = ${n}`,o:i},{a:a-4,t:'endereço de retorno',o:i},{a:a-8,t:`ebp salvo (${prev})`,o:i});prev=a-8;a-=12;}
    return{out,ebp:d?prev:1000};}
  const msgs=['<b>main</b> tem o quadro dele: <code>ebp = 1000</code>, variável <code>x</code> em <code>ebp-4 = 996</code>. Clique em chamar.',
    '<code>push 3</code> (parâmetro) · <code>call fat</code> empilha o <b>endereço de retorno</b> · <code>push ebp</code> salva o ebp de main · <code>mov ebp, esp</code> ⇒ novo ebp = 984. Parâmetro em <code>[ebp+8]</code>.',
    'Mesma coisa para <code>fat(2)</code>: novo <code>ebp = 972</code>. Cada chamada recursiva ganha o <b>seu</b> quadro.',
    '<code>fat(1)</code> é o ponto mais fundo: <b>4 quadros ativos</b> (main, fat(3), fat(2), fat(1)), <code>ebp = 960</code>. Agora é só retornar: <code>leave</code> (<code>mov esp,ebp; pop ebp</code>) + <code>ret</code>.'];
  function drawStk(txt){
    const{out,ebp}=cells(d);
    $('#fStk').replaceChildren(...out.map(c=>h('div',{class:'fr',style:`border-color:${colors[c.o]}${c.o<d?';animation:none':''}`},h('span',{class:'ad'},c.a),c.t,
      c.a===ebp?h('span',{class:'ptr'},'◀ ebp'):null,
      h('span',{class:'mute',style:'margin-left:auto'},c.a===ebp?'':(c.o>0?`fat(${4-c.o})`:'main')))));
    $('#fTxt').innerHTML=txt||msgs[d];
    $('#fCall').textContent=d<3?`⤓ chamar fat(${3-d})`:'(caso base)';
    $('#fCall').disabled=d>=3;$('#fRet').disabled=d<=0;}
  $('#fCall').onclick=()=>{d++;drawStk();};
  $('#fRet').onclick=()=>{d--;const n=3-d,rv=[1,2,6][n-1];drawStk(d?`<code>fat(${n})</code> retornou <b>${rv}</b>${n===1?' (caso base)':` (= ${n} * fat(${n-1}) = ${n} * ${[1,2,6][n-2]})`}. O quadro saiu da pilha e o <code>ebp</code> voltou para o valor salvo.`:'De volta a <code>main</code>: <code>add esp, 4</code> tira o parâmetro e <code>x</code> recebe 6.');};
  $('#fRst').onclick=()=>{d=0;drawStk();};
  drawStk();

})();

/* =====================================================
   REVISÃO
   ===================================================== */
(function(){
  $('#quizFim').append(quiz([
    {q:'Em <code>B1 or M C</code>, o que é corrigido para <code>M.label</code>?',o:['B1.listav','B1.listaf','C.listaf'],a:1,why:'se B1 é <b>falsa</b> ainda dá para o <code>or</code> ser verdadeiro: vai testar C.'},
    {q:'Em <code>B1 and M C</code>, o que é corrigido para <code>M.label</code>?',o:['B1.listav','B1.listaf','C.listav'],a:0,why:'se B1 é <b>verdadeira</b> ainda precisa testar C.'},
    {q:'<code>p != 0 and x / p &gt; 1</code> com <code>p = 0</code>: a divisão é executada?',o:['Sim','Não'],a:1,why:'curto-circuito: a 1ª parte já deu falsa, o <code>and</code> é falso e a divisão nem roda.'},
    {q:'No <code>while</code>, o <code>goto M1.label</code> ao fim do corpo serve para…',o:['sair do laço','voltar ao teste','pular o else'],a:1,why:'M1 é o início do teste: o laço repete.'},
    {q:'Quantos nós <code>*</code> tem o DAG de <code>a*b + c + a*b</code>?',o:['1','2','3'],a:0,why:'a subexpressão repetida vira um único nó com dois pais.'},
    {q:'Quantas instruções de 3 endereços gera <code>a = 2 * b + c</code>?',o:['2','3','4'],a:1,why:'<code>t1 = 2*b</code>, <code>t2 = t1 + c</code>, <code>a = t2</code>.'},
    {q:'Qual atributo sobe dos filhos para o pai?',o:['sintetizado','herdado'],a:0,why:'sintetizado ↑ (filhos → pai); herdado ↓ (pai/irmãos → filho).'},
    {q:'Reference Counting consegue liberar dois objetos que apontam um para o outro?',o:['Sim','Não'],a:1,why:'cada um mantém o contador do outro em 1: o ciclo vaza. Mark and Sweep resolve.'},
    {q:'Em <code>fat(3)</code> de 32 bits, onde fica o parâmetro?',o:['[ebp+8]','[ebp-4]','[ebp+0]'],a:0,why:'<code>ebp+4</code> é o retorno e <code>ebp+0</code> o ebp salvo; o parâmetro vem acima.'}]));
  const items=['Anotar uma árvore com atributos sintetizados (calculadora).','Dizer se uma regra é S-atribuída, L-atribuída ou nenhuma (e justificar).','Refazer a tradução top-down <code>E → T E\'</code> com <code>h</code> e <code>s</code> para uma expressão.','Desenhar AST e DAG de uma expressão.','Gerar código de 3 endereços para expressão, <code>if</code>, <code>if-else</code> e <code>while</code>.','Calcular <code>listav</code>/<code>listaf</code> com <code>and</code>/<code>or</code> e aplicar <code>corrigir</code>.','Explicar curto-circuito e quando faz diferença.','Verificar tipos de uma expressão e apontar onde entra a coerção.','Desenhar a pilha de uma função recursiva (<code>fat</code>).','Comparar Reference Counting × Mark and Sweep.','Rever Assembly/Jasmin (Q12–Q13 da revisão P1).'];
  let st=store.get('ck_p2',[]);if(!Array.isArray(st))st=[];
  function paint(){
    const n=items.filter((_,i)=>st.includes(i)).length;
    $('#ckBar').style.width=(n/items.length*100)+'%';$('#ckTxt').textContent=`${n} de ${items.length} concluídos`;}
  $('#ck').append(items.map((t,i)=>{
    const cb=h('input',{type:'checkbox'});cb.checked=st.includes(i);
    const row=h('label',{class:'chk'+(cb.checked?' done':'')},cb,h('span',{html:t}));
    cb.onchange=()=>{st=cb.checked?[...new Set([...st,i])]:st.filter(x=>x!==i);row.classList.toggle('done',cb.checked);store.set('ck_p2',st);paint();};
    return row;}));
  paint();
})();

