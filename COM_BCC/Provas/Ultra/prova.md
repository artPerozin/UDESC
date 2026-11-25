# Prova Ultra Difícil — Compiladores (P1 + P2)

**Tempo sugerido:** 3h30 · **Total:** 100 pontos · **Sem consulta.**
Gabarito em `gabarito.md` (só abra depois de terminar).

Cobre **tudo** da P1 e da P2: léxico, parsing LL/LR, escopo/memória/parâmetros, Jasmin, tradução dirigida pela sintaxe, AST/DAG, código de 3 endereços, backpatching, semântica, pilha e coleta de lixo.
As questões foram feitas para ter **armadilhas**: leia cada enunciado até o fim.

| Q | Tema | Pts | | Q | Tema | Pts |
|---|---|---|---|---|---|---|
| 1 | LR: SLR × LALR × LR(1) | 12 | | 7 | Semântica e coerção | 8 |
| 2 | LL(1) e ambiguidade | 10 | | 8 | 3 endereços: `for`, `break`, `continue` | 8 |
| 3 | Léxico: AFD e *maximal munch* | 8 | | 9 | Backpatching | 12 |
| 4 | Parâmetros e escopo | 8 | | 10 | Pilha de execução | 6 |
| 5 | Jasmin | 8 | | 11 | Coleta de lixo | 4 |
| 6 | TDS top-down | 8 | | 12 | Verdadeiro ou falso | 8 |

---

## Questão 1 (12 pts): A família LR

Considere a gramática **G1** (produções numeradas):

```
1: S → L = R
2: S → R
3: L → * R
4: L → id
5: R → L
```

a) (3 pts) Aumente a gramática e construa **todos** os conjuntos de itens LR(0) (`I0 ... I9`), indicando as transições.
b) (2 pts) Calcule `FOLLOW(S)`, `FOLLOW(L)` e `FOLLOW(R)`. Monte a tabela **SLR(1)** e aponte o conflito, se houver.
c) (3 pts) No autômato **LR(1)** canônico, qual é o conjunto de lookaheads do item `R → L.` no estado alcançado de `I0` por `L`? Por que isso elimina o conflito? Quantos estados tem o autômato LR(1) canônico de G1 e quantos tem o LALR(1)?
d) (2 pts) Usando a tabela **LALR(1)** (resolvendo o conflito pelo item c), simule o parser para `id = * id $`, mostrando pilha, entrada e ação.
e) (2 pts) Seja **G2**:
```
S → a E a | b E b | a F b | b F a
E → e
F → e
```
G2 é LR(1) mas **não** é LALR(1). Mostre os dois estados do LR(1) que são fundidos, os itens com lookahead e o conflito que a fusão cria.

---

## Questão 2 (10 pts): LL(1) e ambiguidade

```
S → X Y Z
X → x X | ε
Y → y Y | X z
Z → z | ε
```

a) (3 pts) Calcule os conjuntos **anuláveis**, `FIRST` e `FOLLOW` de `S, X, Y, Z`.
b) (3 pts) Monte a tabela LL(1) e aponte **todas** as células com conflito.
c) (2 pts) Mostre que a gramática é **ambígua** exibindo duas derivações mais à esquerda da cadeia `x z`. Explique por que isso torna impossível qualquer correção "local" por fatoração.
d) (2 pts) A linguagem gerada é `x* y* x* z z?`. Escreva uma gramática **LL(1) equivalente** (sem ambiguidade) e justifique em uma frase por que `Z → ε` não gera conflito nela.

---

## Questão 3 (8 pts): Léxico — AFD e *maximal munch*

Tokens:

```
NUM = [0-9]+ ( "." [0-9]+ )? ( [eE] [+-]? [0-9]+ )?
ID  = [a-zA-Z_][a-zA-Z0-9_]*
DOT = "."      PLUS = "+"      MINUS = "-"
```

Espaços separam tokens e são descartados. O scanner usa **maior casamento** (*maximal munch*) e, se o AFD morre num estado não final, **volta** ao último estado final visitado.

a) (3 pts) Desenhe o **AFD mínimo** de `NUM` (sem o estado morto). Quantos estados tem? Quais são finais?
b) (3 pts) Tokenize `3.14e+2.5e1+1.e5-.7 2e+x`. Para cada token, escreva a classe e o lexema. Indique **onde houve retrocesso** e quantos caracteres foram devolvidos.
c) (2 pts) A linguagem `(a|b)* a (a|b)(a|b)` ("o 3º símbolo antes do fim é `a`") tem um AFN de quantos estados? E o AFD **mínimo**? Qual a lição para a conversão AFN → AFD?

---

## Questão 4 (8 pts): Parâmetros e escopo

**Parte A.** Pseudocódigo, arrays começando em 1:

```
proc q(x, y):
    x := x + 1
    y := y + 10

i := 1;  a[1] := 0;  a[2] := 0
q(i, a[i])
```

Dê os valores finais de `i`, `a[1]`, `a[2]` para cada mecanismo:

a) (1 pt) por **valor**
b) (1 pt) por **referência** (o endereço de `a[i]` é calculado **na chamada**)
c) (1 pt) por **valor-resultado** (cópia na entrada e na saída; o endereço de saída é calculado na chamada)
d) (1 pt) por **nome** (a expressão `a[i]` é reavaliada a cada uso)

**Parte B.** Pseudocódigo com funções como parâmetro:

```
var x = 1
function f()  { return x }
function g(h) { var x = 2;  return h() + x }
function main() { var x = 3;  return g(f) }
```

e) (1 pt) Valor de `main()` com **escopo léxico**.
f) (1 pt) Valor com **escopo dinâmico** e *shallow binding* (a função usa o ambiente de onde é **chamada**).
g) (1 pt) Valor com **escopo dinâmico** e *deep binding* (a função usa o ambiente de quando foi **passada** como argumento).
h) (1 pt) Explique em uma frase qual ambiente `f` enxerga em cada um dos três casos.

---

## Questão 5 (8 pts): Jasmin

```java
static int f(int n) {
    int s = 0;
    for (int i = 1; i <= n; i++) {
        if (i % 2 == 0 && i > 3) s += i;
        else s -= 1;
    }
    return s;
}
```

Variáveis: `n`=0, `s`=1, `i`=2.

a) (5 pts) Escreva `f` em **Jasmin**, com o teste do `for` no topo, `&&` em curto-circuito (um desvio por condição, ambos para o `else`) e `.limit stack` / `.limit locals`.
b) (1 pt) Qual o `.limit stack` mínimo e em qual instrução ele é atingido?
c) (1 pt) Quais comandos do código podem usar `iinc` e quais não? Por quê?
d) (1 pt) Qual o valor de `f(6)`? Mostre `s` ao fim de cada iteração.

---

## Questão 6 (8 pts): Tradução dirigida pela sintaxe top-down

Esquema (`h` herdado, `s` sintetizado), **sem** recursão à esquerda:

```
E  → T {E'.h = T.val} E' {E.val = E'.s}
E' → + T {E'1.h = E'.h + T.val} E'1 {E'.s = E'1.s}
E' → - T {E'1.h = E'.h - T.val} E'1 {E'.s = E'1.s}
E' → ε {E'.s = E'.h}
T  → F {T'.h = F.val} T' {T.val = T'.s}
T' → * F {T'1.h = T'.h * F.val} T'1 {T'.s = T'1.s}
T' → ε {T'.s = T'.h}
F  → const {F.val = const.lexval}
F  → ( {push(T'.h); push(E'.h)} E {E'.h = pop(); T'.h = pop(); F.val = E.val} )
```

Os atributos `h` são **variáveis globais únicas** do parser (uma só `E'.h`, uma só `T'.h`), como no slide.

a) (4 pts) Calcule `E.val` para `20 - 4 - 3 * 2 + 1`, mostrando `h` e `s` de cada `E'` e `T'`.
b) (2 pts) Um colega escreveu, direto da gramática com recursão à **direita**: `E → T + E1 {E.val = T.val + E1.val} | T - E1 {E.val = T.val - E1.val} | T`. Qual valor ele obtém para a expressão do item (a)? Qual propriedade da linguagem foi quebrada?
c) (2 pts) Para `2 * (3 + 4) - 1` e para `1 + (2 * 3)`, diga o resultado se o `pop` **não restaurar** `T'.h` (e depois se não restaurar `E'.h`). Qual das duas salvaguardas importa em cada expressão?

---

## Questão 7 (8 pts): Análise semântica e coerção

Regras:
- `int op int → int` (inclusive `/`, que é divisão inteira). Se um operando é `double`, o `int` é convertido (`intToDouble`) e o resultado é `double`.
- Atribuição `int → double` converte; `double → int` converte **com advertência** (`doubleToInt`).
- `string` só aparece em **atribuição** e em **comparação** (`==`) com outra `string`.
- Comparação `<` entre `int` e `double` converte o `int`.

Declarações: `int a, b; double d, e; string s;`

Para cada comando, diga **OK / advertência / erro** e escreva a **expressão com as conversões inseridas** (uma por 1 pt, itens a–e):

a) `d = a / b + a / 2.0;`
b) `a = a / 2.0 * b;`
c) `if (s == "x" and a < d) b = b + 1;` (analise a condição)
d) `s = s + "!";`
e) `e = (a + b) / (d - 1) * 2;`

f) (3 pts) Escreva a regra semântica de `E → E1 / T` que calcula `E.tipo`, insere as conversões na AST (`E.ptr`) e emite erro quando algum operando é `string`. Use `criarNo`, `intToDouble` e `error()`.

---

## Questão 8 (8 pts): Código de 3 endereços — `for`, `break`, `continue`

```
s = 0;
for (i = 0; i < n; i = i + 1) {
    if (v[i] < 0) continue;
    if (v[i] == k) break;
    s = s + v[i];
}
```

Regras: use **teste invertido** na condição do `for`; `if (c) break;` e `if (c) continue;` podem ser **um único desvio condicional**; `continue` salta para o incremento; cada ocorrência de `v[i]` é traduzida **separadamente** (`t = v[i]`).

a) (4 pts) Gere o código de 3 endereços.
b) (2 pts) Para `v = [3, -1, 5, 7]`, `n = 4`, `k = 5`: quantas instruções são **executadas** e qual o valor final de `s`?
c) (2 pts) Um colega diz: "montando o DAG do corpo, as três cargas de `v[i]` viram uma só". Isso é correto? Justifique com o conceito de bloco básico.

---

## Questão 9 (12 pts): Backpatching

Regras do curso (instruções numeradas a partir de **100**; cada atribuição gera **uma** instrução):

```
B → B1 or M C   { corrigir(B1.listaf, M.label); B.listav = merge(B1.listav, C.listav); B.listaf = C.listaf }
B → B1 and M C  { corrigir(B1.listav, M.label); B.listaf = merge(B1.listaf, C.listaf); B.listav = C.listav }
C → not C1      { C.listav = C1.listaf; C.listaf = C1.listav }
C → ( B )       { C.listav = B.listav; C.listaf = B.listaf }
C → E1 rel E2   { gera `if E1 rel E2 goto _` e `goto _` }
S → while M1 ( B ) M2 S1
      { corrigir(B.listav, M2.label); gerar(goto M1.label); corrigir(B.listaf, novoLabel()) }
S → if ( B ) then M1 S1 N else M2 S2
      { corrigir(B.listav, M1.label); corrigir(B.listaf, M2.label); corrigir(N.listav, novoLabel()) }
```

Código:

```
while (a < b and (c == d or not (e > f)))
    if (x < y or z < w) s = s + 1; else s = s - 1;
```

a) (5 pts) Gere **todas** as instruções com destinos preenchidos.
b) (4 pts) Dê `listav` e `listaf` de `B` (a condição do `while`) e o `corrigir`/`merge` aplicado em cada `and`, `or` e `not`.
c) (3 pts) Quais instruções são executadas se (i) `a >= b`? (ii) `a < b`, `c != d` e `e > f`? Em cada caso, o laço termina?

---

## Questão 10 (6 pts): Pilha de execução

```c
int g(int a, int b) {
    int t = a * b;
    if (a == 0) return t + b;
    return g(a - 1, t + 1);
}
int main() {
    int r;
    r = g(2, 3);
    return 0;
}
```

Convenção de 32 bits: argumentos empilhados da **direita para a esquerda**, `call` empilha o retorno, `push ebp; mov ebp, esp; sub esp, 4` (uma variável local). O `ebp` de `main` vale **2000**; `main` só tem `r`. Cada valor ocupa 4 bytes e a pilha cresce para endereços menores.

a) (3 pts) Desenhe a pilha no ponto mais fundo da recursão, de 2000 para baixo, com `r`, argumentos, retornos, `ebp` salvos e `t` de cada quadro (com os valores).
b) (1 pt) Qual o `ebp` e o endereço de `a` e de `b` em cada chamada? Qual o tamanho de um registro de ativação?
c) (2 pts) `g` é recursiva de cauda. O que um compilador com otimização de chamada de cauda faz com a pilha? Quantos quadros de `g` existem no ponto mais fundo? Qual o valor final de `r`?

---

## Questão 11 (4 pts): Coleta de lixo

Raízes: `r1 → A`, `r2 → B`. Referências entre objetos:

```
A → C     B → C     C → D     D → C     E → A     F → E     E → F
```

a) (1 pt) Contador de referências de cada objeto (A a F).
b) (2 pts) Execute `r2 = null`, depois `r1 = null`. O que o **Reference Counting** libera a cada passo? O que **vaza**?
c) (1 pt) No estado **inicial**, o que o **Mark and Sweep** libera? E no estado **final** (sem raízes)?

---

## Questão 12 (8 pts): Verdadeiro ou falso (2 pts cada)

Responda e **justifique**. Se for falso, dê um contraexemplo.

a) Toda gramática LL(1) é SLR(1).
b) A fusão de estados do LR(1) feita pelo LALR(1) pode criar um conflito **shift/reduce** que não existia.
c) Uma gramática ambígua pode ser LL(1) depois de fatorada à esquerda.
d) Dois nós de um DAG com a mesma expressão podem **sempre** ser compartilhados.
