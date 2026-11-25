/* =====================================================
   mini-linguagem: expressões, condições e comandos (usada nos geradores de código)
   ===================================================== */
function langTok(src){
  const out=[],re=/\s*(\d+|[A-Za-z_]\w*|<=|>=|==|!=|&&|\|\||[-+*\/%()=<>!;{},])/y;let m,last=0;
  while((m=re.exec(src))){out.push(m[1]);last=re.lastIndex;}
  if(src.slice(last).trim())throw new Error(`símbolo inesperado: "${src.slice(last).trim()[0]}"`);
  return out;}
function langParse(src,o={}){
  const t=langTok(src).map(x=>x==='and'?'&&':x==='or'?'||':x==='not'?'!':x);
  let p=0;const KW=new Set(['if','else','while','println','then']);
  const isId=x=>/^[A-Za-z_]/.test(x||'')&&!KW.has(x),isNum=x=>/^\d/.test(x||'');
  const show=x=>x==null?'o texto acabou':`"${x}"`;
  const eat=x=>{if(t[p]!==x)throw new Error(`esperava "${x}" mas veio ${show(t[p])}`);p++;};
  function F(){const x=t[p];
    if(x==='('){p++;const e=E();eat(')');return e;}
    if(isNum(x)){p++;return{t:'num',v:x};}
    if(isId(x)){p++;return{t:'id',name:x};}
    throw new Error(x?`não esperava "${x}"`:'expressão incompleta');}
  function T(){let l=F();while(t[p]==='*'||t[p]==='/'||t[p]==='%'){const op=t[p++];l={t:'bin',op,l,r:F()};}return l;}
  function E(){let l=T();while(t[p]==='+'||t[p]==='-'){const op=t[p++];l={t:'bin',op,l,r:T()};}return l;}
  const RELS=['<','>','<=','>=','==','!='];
  function C(){
    if(t[p]==='!'){p++;return{t:'not',c:C()};}
    if(t[p]==='('){const save=p;try{p++;const b=B();eat(')');return b;}catch(e){p=save;}}
    const l=E();const op=t[p];
    if(!RELS.includes(op))throw new Error(`esperava um operador relacional (< > <= >= == !=) mas veio ${show(op)}`);
    p++;return{t:'rel',op,l,r:E()};}
  function A(){let l=C();while(t[p]==='&&'){p++;l={t:'and',l,r:C()};}return l;}
  function O(){let l=A();while(t[p]==='||'){p++;l={t:'or',l,r:A()};}return l;}
  function B(){
    if(o.flat){let l=C();while(t[p]==='&&'||t[p]==='||'){const op=t[p++];l={t:op==='&&'?'and':'or',l,r:C()};}return l;}
    return O();}
  function S(){
    const x=t[p];
    if(x==='{'){p++;const list=[];while(t[p]!=='}'){if(p>=t.length)throw new Error('falta "}"');list.push(S());}p++;return{t:'block',list};}
    if(x==='if'){p++;eat('(');const c=B();eat(')');if(t[p]==='then')p++;const a=S();let b=null;if(t[p]==='else'){p++;b=S();}return{t:'if',c,a,b};}
    if(x==='while'){p++;eat('(');const c=B();eat(')');return{t:'while',c,body:S()};}
    if(x==='println'){p++;eat('(');const e=E();eat(')');semi();return{t:'print',e};}
    if(isId(x)&&t[p+1]==='='){p+=2;const e=E();semi();return{t:'asg',name:x,e};}
    throw new Error(x?`comando inesperado: "${x}"`:'faltou um comando');}
  function semi(){if(t[p]===';')p++;else if(p<t.length)throw new Error(`esperava ";" mas veio ${show(t[p])}`);}
  if(o.cond){const b=B();if(p<t.length)throw new Error(`sobrou ${show(t[p])}`);return b;}
  const list=[];while(p<t.length)list.push(S());
  if(!list.length)throw new Error('digite um programa');
  return{t:'block',list};}
const PREC={'+':1,'-':1,'*':2,'/':2,'%':2};
function exprText(e,pp=0){
  if(e.t==='num')return e.v;if(e.t==='id')return e.name;
  const q=PREC[e.op],s=`${exprText(e.l,q)} ${e.op} ${exprText(e.r,q+0.5)}`;return q<pp?`(${s})`:s;}
function condText(c,top=true){
  if(c.t==='rel')return `${exprText(c.l)} ${c.op} ${exprText(c.r)}`;
  if(c.t==='not')return `not ${c.c.t==='rel'?'('+condText(c.c)+')':condText(c.c,false)}`;
  const s=`${condText(c.l,false)} ${c.t} ${condText(c.r,false)}`;return top?s:`(${s})`;}
function condVars(c,set=new Set()){
  const ev=e=>{if(e.t==='id')set.add(e.name);else if(e.t==='bin'){ev(e.l);ev(e.r);}};
  if(c.t==='rel'){ev(c.l);ev(c.r);}else if(c.t==='not')condVars(c.c,set);else{condVars(c.l,set);condVars(c.r,set);}
  return set;}
