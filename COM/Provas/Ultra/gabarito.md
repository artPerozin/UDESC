# Gabarito — Prova Ultra Difícil (P1 + P2)

**O que foi conferido por programa:** Q1, Q2 (autômatos LR(0)/LR(1)/LALR, FIRST/FOLLOW, tabelas, conflitos, equivalência das gramáticas até tamanho 6), Q3 (tokenização), Q5 (o Jasmin foi montado com `jasmin.jar` e executado com `-Xverify:all`: `f(6)=6`), Q8 (contagem de instruções), Q9 (gerador de backpatching) e Q10 (endereços).
**O que foi resolvido só à mão:** Q4, Q6, Q7, Q11 e as justificativas da Q12. Se algo divergir do que o professor ensinou, vale o professor.

---

## Questão 1

**a)** Gramática aumentada: `0: S' → S`.

| Estado | Itens | Transições |
|---|---|---|
| I0 | `S'→.S`, `S→.L=R`, `S→.R`, `L→.*R`, `L→.id`, `R→.L` | S→I1, L→I2, R→I3, `*`→I4, id→I5 |
| I1 | `S'→S.` | |
| I2 | `S→L.=R`, `R→L.` | `=`→I6 |
| I3 | `S→R.` | |
| I4 | `L→*.R`, `R→.L`, `L→.*R`, `L→.id` | R→I7, L→I8, `*`→I4, id→I5 |
| I5 | `L→id.` | |
| I6 | `S→L=.R`, `R→.L`, `L→.*R`, `L→.id` | R→I9, L→I8, `*`→I4, id→I5 |
| I7 | `L→*R.` | |
| I8 | `R→L.` | |
| I9 | `S→L=R.` | |

**b)** `FOLLOW(S) = {$}` · `FOLLOW(L) = {=, $}` · `FOLLOW(R) = {=, $}`.
`=` entra em `FOLLOW(L)` por `S → L = R`; `FOLLOW(R) ⊆ FOLLOW(L)` por `R → L` e `FOLLOW(L) ⊆ FOLLOW(R)` por `L → * R`, então os dois ficam iguais.

Tabela SLR(1):

| | `=` | `*` | id | `$` | S | L | R |
|---|---|---|---|---|---|---|---|
| 0 | | s4 | s5 | | 1 | 2 | 3 |
| 1 | | | | acc | | | |
| 2 | **s6 / r5** | | | r5 | | | |
| 3 | | | | r2 | | | |
| 4 | | s4 | s5 | | | 8 | 7 |
| 5 | r4 | | | r4 | | | |
| 6 | | s4 | s5 | | | 8 | 9 |
| 7 | r3 | | | r3 | | | |
| 8 | r5 | | | r5 | | | |
| 9 | | | | r1 | | | |

**Conflito shift/reduce** em `[I2, =]`: `s6` (de `S→L.=R`) contra `r5` (de `R→L.`, porque `= ∈ FOLLOW(R)`).

**c)** No LR(1), o estado `goto(I0, L)` tem `S→L.=R, $` e `R→L., $`: o lookahead de `R→L.` é **só `{$}`**. Como a redução só vale em `$`, a coluna `=` fica só com o shift: **sem conflito**.
Motivo: `R → L` no início da frase dá `S → R`, que só é seguido por `$`. O `=` segue `R` apenas dentro de `* R = ...`, contexto que **não** é esse estado. O FOLLOW mistura todos os contextos; o LR(1) mantém o contexto.
**LR(1) canônico: 14 estados. LALR(1): 10** (o mesmo número de estados do LR(0)/SLR). Os 4 estados a mais no LR(1) são cópias de I4, I5, I7 e I8 com lookahead `{$}` em vez de `{=, $}`.

**d)** Tabela LALR(1) = tabela acima com `[2, =] = s6` (sem o `r5`). Produções: 1 `S→L=R`, 2 `S→R`, 3 `L→*R`, 4 `L→id`, 5 `R→L`.

| Pilha | Entrada | Ação |
|---|---|---|
| 0 | id = * id $ | s5 |
| 0 id 5 | = * id $ | r4 (`L→id`), desempilha 1, goto(0,L)=2 |
| 0 L 2 | = * id $ | s6 |
| 0 L 2 = 6 | * id $ | s4 |
| 0 L 2 = 6 * 4 | id $ | s5 |
| 0 L 2 = 6 * 4 id 5 | $ | r4, goto(4,L)=8 |
| 0 L 2 = 6 * 4 L 8 | $ | r5 (`R→L`), goto(4,R)=7 |
| 0 L 2 = 6 * 4 R 7 | $ | r3 (`L→*R`), desempilha 2, goto(6,L)=8 |
| 0 L 2 = 6 L 8 | $ | r5, goto(6,R)=9 |
| 0 L 2 = 6 R 9 | $ | r1 (`S→L=R`), desempilha 3, goto(0,S)=1 |
| 0 S 1 | $ | **aceita** |

**e)** Em G2, depois de ler `a e` o LR(1) tem `{E→e., a ; F→e., b}`; depois de `b e` tem `{E→e., b ; F→e., a}`. Os lookaheads são **disjuntos**, então não há conflito.
Os dois têm o **mesmo núcleo** `{E→e., F→e.}`, e o LALR os funde em `{E→e., {a,b} ; F→e., {a,b}}`: **conflito reduce/reduce** nas colunas `a` e `b`. (LR(1): 14 estados; LALR: 13.) O SLR também falha, pois `FOLLOW(E) = FOLLOW(F) = {a, b}`.

---

## Questão 2

**a)** Anuláveis: **X, Z** (Y não: `Y → X z` exige `z`; S não, pois Y não anula).

| | FIRST | FOLLOW |
|---|---|---|
| S | {x, y, z} | {$} |
| X | {x} (+ε) | {x, y, z} |
| Y | {x, y, z} | {z, $} |
| Z | {z} (+ε) | {$} |

`FIRST(Y) ∋ z` porque `X` é anulável em `Y → X z`. `FOLLOW(X) = FIRST(Y Z...) ∪ {z}` (por `S → X Y Z` e `Y → X z`) = {x, y, z}. `FOLLOW(Y) = FIRST(Z) ∪ FOLLOW(S) = {z, $}`.

**b)**

| | x | y | z | $ |
|---|---|---|---|---|
| S | `S→XYZ` | `S→XYZ` | `S→XYZ` | |
| X | **`X→xX` e `X→ε`** | `X→ε` | `X→ε` | |
| Y | `Y→Xz` | `Y→yY` | `Y→Xz` | |
| Z | | | `Z→z` | `Z→ε` |

**Um único conflito:** `[X, x]` (porque `x ∈ FIRST(xX)` e `x ∈ FOLLOW(X)`).

**c)** Cadeia `x z`:
1. `S ⇒ XYZ ⇒ xXYZ ⇒ xYZ ⇒ xXzZ ⇒ xzZ ⇒ xz` (o `x` vem do **primeiro** `X`; o `X` de `Y` some).
2. `S ⇒ XYZ ⇒ YZ ⇒ XzZ ⇒ xXzZ ⇒ xzZ ⇒ xz` (o primeiro `X` some; o `x` vem do `X` dentro de `Y`).

Duas derivações mais à esquerda ⇒ **ambígua**. Nenhuma gramática ambígua é LL(k) nem LR(k), e a fatoração só reorganiza prefixos sem mudar as árvores: a ambiguidade (dois `x*` adjacentes em `S → X Y`, com o segundo escondido em `Y`) precisa ser **removida da estrutura da gramática**.

**d)** Uma solução (verificada por enumeração: gera as mesmas cadeias até tamanho 6 e a tabela não tem conflito):

```
S → x S | y T | z Z
T → y T | x U | z Z
U → x U | z Z
Z → z | ε
```

`S` consome o `x*` inicial, `T` o `y*`, `U` o `x*` final. `Z → ε` não conflita porque `FOLLOW(Z) = {$}` e `FIRST(Z) = {z}`: disjuntos.

---

## Questão 3

**a)** AFD mínimo de `NUM`: **7 estados** (sem o morto).

| Estado | Significado | Final? |
|---|---|---|
| q0 | início | não |
| q1 | parte inteira (`[0-9]+`) | **sim** |
| q2 | após `.` | não |
| q3 | parte decimal | **sim** |
| q4 | após `e`/`E` | não |
| q5 | após sinal do expoente | não |
| q6 | dígitos do expoente | **sim** |

Transições: q0 −d→ q1 · q1 −d→ q1 · q1 −`.`→ q2 · q1 −e/E→ q4 · q2 −d→ q3 · q3 −d→ q3 · q3 −e/E→ q4 · q4 −d→ q6 · q4 −`+`/`-`→ q5 · q5 −d→ q6 · q6 −d→ q6.
São distinguíveis: q1 tem `.` e q3 não; q3 tem `e` e q6 não; os três finais se distinguem dos não finais.

**b)** Tokens:

| # | Classe | Lexema | Observação |
|---|---|---|---|
| 1 | NUM | `3.14e+2` | para em q6 (o `.` seguinte não tem transição) |
| 2 | DOT | `.` | NUM não começa com `.` |
| 3 | NUM | `5e1` | |
| 4 | PLUS | `+` | |
| 5 | NUM | `1` | **retrocesso de 1 char**: leu `1`, `.`, parou em `e` no q2 (não final); volta ao q1 |
| 6 | DOT | `.` | o ponto devolvido |
| 7 | ID | `e5` | |
| 8 | MINUS | `-` | |
| 9 | DOT | `.` | |
| 10 | NUM | `7` | |
| 11 | NUM | `2` | **retrocesso de 2 chars**: leu `2`, `e`, `+`, morreu em `x` no q5; volta ao q1 |
| 12 | ID | `e` | ID para em `+` |
| 13 | PLUS | `+` | |
| 14 | ID | `x` | |

Total devolvido: **3 caracteres** (1 + 2). O scanner precisa guardar "último estado final e posição".

**c)** AFN: **4 estados** (q0 com laço em a,b; `a` → q1; q1 −a,b→ q2; q2 −a,b→ q3 final). AFD mínimo: **8 estados** (= 2³, o AFD precisa lembrar os 3 últimos símbolos). **Lição:** a construção de subconjuntos pode explodir de n para 2ⁿ estados; AFN pequeno não implica AFD pequeno.

---

## Questão 4

**Parte A**

| | `i` | `a[1]` | `a[2]` | Por quê |
|---|---|---|---|---|
| a) valor | 1 | 0 | 0 | só cópias |
| b) referência | 2 | **10** | 0 | `y` é alias de `a[1]` (endereço fixado na chamada) |
| c) valor-resultado | 2 | **10** | 0 | `x=1`, `y=a[1]=0` na entrada; `x=2`, `y=10`; na saída `i:=2`, `a[1]:=10` |
| d) nome | 2 | 0 | **10** | `y := y + 10` vira `a[i] := a[i] + 10` e, nessa hora, `i` já vale 2 |

**Parte B**

e) **Léxico:** `f` vê o `x` global ⇒ `h() = 1`; `g` soma seu `x = 2` ⇒ **3**.
f) **Dinâmico, shallow:** `f` é chamada dentro de `g`, onde o `x` mais recente é o de `g` (2) ⇒ `2 + 2 = ` **4**.
g) **Dinâmico, deep:** `f` usa o ambiente de quando foi passada, em `main` (`x = 3`) ⇒ `3 + 2 = ` **5**.
h) Léxico: o ambiente de **definição** (global). Shallow: o ambiente de **chamada** (`g`). Deep: o ambiente de **passagem** (`main`).

---

## Questão 5

**a)**

```
.limit stack 2
.limit locals 3

    iconst_0
    istore_1            ; s = 0
    iconst_1
    istore_2            ; i = 1
teste:
    iload_2
    iload_0
    if_icmpgt fim       ; i > n  -> sai
    iload_2
    iconst_2
    irem
    ifne senao          ; i % 2 != 0 -> else
    iload_2
    iconst_3
    if_icmple senao     ; i <= 3 -> else
    iload_1
    iload_2
    iadd
    istore_1            ; s = s + i
    goto passo
senao:
    iinc 1 -1           ; s = s - 1
passo:
    iinc 2 1            ; i++
    goto teste
fim:
    iload_1
    ireturn
```

(Um `iload_1; iconst_1; isub; istore_1` no `else` também vale.)

**b)** **`.limit stack 2`**, atingido já no primeiro teste, em `iload_0` (profundidade 2 antes de `if_icmpgt`); também em `iload_2; iconst_2` e em `iload_1; iload_2`.
**c)** `iinc` serve para `i++` e `s -= 1`: soma uma **constante** (cabe em um byte com sinal, ou `wide`) direto numa variável local. `s += i` **não** pode, pois o operando é outra variável.
**d)** `f(6) = ` **6**. Fim de cada iteração: `i=1: -1`, `i=2: -2`, `i=3: -3`, `i=4: 1` (par e > 3: `-3+4`), `i=5: 0`, `i=6: 6`.

---

## Questão 6

**a)** `20 - 4 - 3 * 2 + 1 = ` **11**.

| Passo | Cálculo |
|---|---|
| `T` do `20` | `T'.h = 20`, `T'→ε`: `T'.s = 20` ⇒ `T.val = 20` ⇒ `E'.h = 20` |
| `E' → - T E'1`, `T = 4` | `T.val = 4` ⇒ `E'1.h = 20 - 4 = 16` |
| `E'1 → - T E'2`, `T = 3 * 2` | `T'.h = 3`; `T'1.h = 3*2 = 6`; `T'1.s = 6` ⇒ `T.val = 6` ⇒ `E'2.h = 16 - 6 = 10` |
| `E'2 → + T E'3`, `T = 1` | `T.val = 1` ⇒ `E'3.h = 10 + 1 = 11` |
| `E'3 → ε` | `E'3.s = 11` ⇒ `E'2.s = E'1.s = E'.s = 11` ⇒ `E.val = 11` |

**b)** O colega calcula `20 - (4 - (6 + 1)) = 20 - (4 - 7) = ` **23**. A recursão à direita faz os operadores **associarem à direita**; `-` não é associativo, e a linguagem exige **associatividade à esquerda**. O atributo herdado `h` existe para devolver a associatividade à esquerda.

**c)**
- `2 * (3 + 4) - 1` (correto: **13**). Sem restaurar `T'.h`: o último `T'.h` escrito dentro dos parênteses é `4`, então `T'1.h = 4 * 7 = 28` ⇒ resultado **27**. Sem restaurar `E'.h`: continua **13**, pois `E'.h = T.val` é reatribuído depois de `T`. **Importa `T'.h`.**
- `1 + (2 * 3)` (correto: **7**). Sem restaurar `T'.h`: continua **7** (`T'.h = F.val` é reatribuído depois de `F`). Sem restaurar `E'.h`: a expressão interna deixa `E'.h = 6`, então `E'1.h = 6 + 6 = ` **12**. **Importa `E'.h`.**

---

## Questão 7

| | Resultado | Expressão com conversões |
|---|---|---|
| a | **OK** (com conversões) | `d = intToDouble(a / b) + intToDouble(a) / 2.0` (`a/b` é `int`; só depois vira `double`) |
| b | **Advertência** | `a = doubleToInt((intToDouble(a) / 2.0) * intToDouble(b))` |
| c | **OK** | `s == "x"` (string × string) e `intToDouble(a) < d`; `b = b + 1` sem conversão |
| d | **Erro** | `+` com `string`; string só em atribuição e comparação |
| e | **OK** (3 conversões) | `e = (intToDouble(a + b) / (d - intToDouble(1))) * intToDouble(2)` |

Ponto de atenção: em (a) e (e) o `int/int` ou `int+int` interno **continua inteiro** e só converte ao encontrar um `double`.

**f)**

```
E → E1 / T {
    se (E1.tipo = string ou T.tipo = string) então error()
    senão se (E1.tipo = int e T.tipo = int) então {
        E.tipo = int;
        E.ptr  = criarNo('/', E1.ptr, T.ptr)
    } senão {
        E.tipo = double;
        esq = (E1.tipo = int) ? criarNo(intToDouble, E1.ptr) : E1.ptr;
        dir = (T.tipo  = int) ? criarNo(intToDouble, T.ptr)  : T.ptr;
        E.ptr = criarNo('/', esq, dir)
    }
}
```

---

## Questão 8

**a)**

```
        s = 0
        i = 0
L1:     if i >= n goto L5
        t1 = v[i]
        if t1 < 0 goto L4
        t2 = v[i]
        if t2 == k goto L5
        t3 = v[i]
        s = s + t3
L4:     i = i + 1
        goto L1
L5:
```

`continue` salta para o incremento (`L4`); `break` salta para fora (`L5`). Aceita-se `t4 = s + t3; s = t4` (1 instrução a mais por iteração completa).

**b)** **21** instruções executadas, `s = ` **3**.
- Inicialização: 2.
- `i=0` (3): `if`, `t1`, `if`, `t2`, `if`, `t3`, `s=`, `i=`, `goto` = **9**.
- `i=1` (−1): `if`, `t1`, `if` (salta para `L4`), `i=`, `goto` = **5**.
- `i=2` (5): `if`, `t1`, `if`, `t2`, `if t2 == k` (salta para `L5`) = **5**.

**c)** **Incorreto.** O DAG vale **dentro de um bloco básico**. Entre as cargas há desvios (`if t1 < 0`, `if t2 == k`), então cada `v[i]` fica em um bloco diferente. Eliminar as repetições exige análise **global** (expressões disponíveis), checando que nem `v` nem `i` mudam no caminho. Aqui isso vale, mas o DAG, sozinho, não enxerga.

---

## Questão 9

**a)** `M2.label = 106`; o `if-else` termina em 113; saída do laço = 114.

```
100: if a < b goto 102
101: goto 114
102: if c == d goto 106
103: goto 104
104: if e > f goto 114
105: goto 106
106: if x < y goto 110
107: goto 108
108: if z < w goto 110
109: goto 112
110: s = s + 1
111: goto 113
112: s = s - 1
113: goto 100
114:
```

**b)**

| Passo | Efeito |
|---|---|
| `a<b` | 100/101: `listav={100}`, `listaf={101}` |
| `c==d` | 102/103: `{102}` / `{103}` |
| `e>f` | 104/105: `{104}` / `{105}` |
| `not (e>f)` | troca: `listav = {105}`, `listaf = {104}` |
| `or` (interno), `M.label = 104` | `corrigir({103}, 104)`; `listav = merge({102},{105}) = {102,105}`; `listaf = {104}` |
| `( ... )` | copia as listas |
| `and`, `M.label = 102` | `corrigir({100}, 102)`; `listaf = merge({101},{104}) = {101,104}`; `listav = {102,105}` |

**`B.listav = {102, 105}` · `B.listaf = {101, 104}`.**
Depois, o `while` faz `corrigir({102,105}, 106)` (corpo) e `corrigir({101,104}, 114)` (saída). O `if` interno: `corrigir({106,108}, 110)`, `corrigir({107}, 108)` (via `M` do `or`), `corrigir({109}, 112)` e `corrigir(N = {111}, 113)`.

**c)**
- (i) `a >= b`: executa **100** (não desvia) e **101** (`goto 114`). O laço termina (2 instruções).
- (ii) `a < b`, `c != d`, `e > f`: **100** (vai a 102), **102** (não desvia), **103** (`goto 104`), **104** (`e > f` verdadeiro, vai a 114). O laço termina: `c == d` é falso e `not (e>f)` é falso, então o `or` é falso. As instruções 105 a 113 não rodam.

---

## Questão 10

**a)** (`g(2,3)` → `g(1,7)` → `g(0,8)`)

```
2000  ebp salvo de main        ← ebp de main = 2000
1996  r
1992  b = 3                    ← argumentos de g(2,3)
1988  a = 2
1984  ret (volta p/ main)
1980  ebp salvo (2000)         ← ebp de g(2,3) = 1980
1976  t = 6
1972  b = 7                    ← argumentos de g(1,7)
1968  a = 1
1964  ret (volta p/ g)
1960  ebp salvo (1980)         ← ebp de g(1,7) = 1960
1956  t = 7
1952  b = 8                    ← argumentos de g(0,8)
1948  a = 0
1944  ret (volta p/ g)
1940  ebp salvo (1960)         ← ebp de g(0,8) = 1940
1936  t = 0
```

**b)**

| Chamada | `ebp` | `a` (`ebp+8`) | `b` (`ebp+12`) | `t` (`ebp-4`) |
|---|---|---|---|---|
| `g(2,3)` | 1980 | 1988 | 1992 | 1976 |
| `g(1,7)` | 1960 | 1968 | 1972 | 1956 |
| `g(0,8)` | 1940 | 1948 | 1952 | 1936 |

Cada registro de ativação tem **20 bytes** (2 argumentos + retorno + `ebp` salvo + `t`).

**c)** Como a chamada recursiva é a **última ação** (o retorno de `g` é o resultado da chamada), o compilador pode **reaproveitar o quadro**: sobrescreve `a` e `b`, e troca o `call` por um `jmp`, sem empilhar retorno nem `ebp`. Fica **1 quadro** de `g` (pilha de profundidade constante, sem risco de estouro), contra **3** sem a otimização. Valor final: **`r = 8`**.

---

## Questão 11

**a)** `A = 2` (r1 e E) · `B = 1` (r2) · `C = 3` (A, B, D) · `D = 1` (C) · `E = 1` (F) · `F = 1` (E).

**b)**
- `r2 = null`: `B` vai a 0 ⇒ **libera B**; `C` cai para 2 (vivo).
- `r1 = null`: `A` cai para **1** (E ainda aponta) ⇒ **nada é liberado**.
- **Vazam A, C, D, E, F**: sem raízes, mas com contadores ≥ 1 por causa dos ciclos `C ↔ D` e `E ↔ F` (e `E → A` mantém A vivo).

**c)** Estado **inicial**: marca A, B, C, D a partir das raízes; **libera E e F** (o ciclo, sem raiz). Estado **final** (sem raízes, B já liberado): nada é marcado ⇒ **libera A, C, D, E, F**.

---

## Questão 12

a) **Falso.** `S → A a A b | B b B a`, `A → ε`, `B → ε` é LL(1) (`FIRST` das alternativas: `{a}` e `{b}`), mas não é SLR(1): em `I0` há `A → .` e `B → .` e `FOLLOW(A) = FOLLOW(B) = {a, b}` ⇒ conflito reduce/reduce. (É LR(1) e LALR(1): com lookahead `A` reduz em `a` e `B` em `b`.)
b) **Falso.** A fusão só **une lookaheads** de estados com o **mesmo núcleo**, e os shifts dependem só do núcleo. Se o estado fundido tem shift em `t` e reduce com lookahead `t`, o estado original que tinha esse lookahead já tinha o mesmo shift ⇒ o conflito já existia no LR(1). A fusão só cria **reduce/reduce** (veja G2, Q1e).
c) **Falso.** Gramática ambígua nunca é LL(k) nem LR(k); a fatoração não elimina ambiguidade. Exemplo: o *dangling else* da P1, que depois de fatorado ainda tem duas produções em `[C', else]`.
d) **Falso.** (1) Se a subexpressão tem **efeito colateral** (`f(x) + f(x)`, `i++ * i++`), compartilhar muda o programa. (2) Se uma variável é **reatribuída** entre as ocorrências (`t1 = a*b; a = a+1; t2 = a*b`), os valores diferem: ao ver a atribuição o DAG precisa "matar" o nó `a*b`.

---

### Pontuação

| Faixa | Leitura |
|---|---|
| ≥ 80 | dominou a matéria, a P1 e a P2 reais tendem a parecer fáceis |
| 60–79 | bom; refaça as questões em que perdeu (`P1/guia.md`, `P2/guia.md`) |
| 40–59 | refaça Q1, Q2 e Q9 (valem 34 pontos) e depois os simulados `P1/simulado.md` e `P2/simulado.md` |
| < 40 | volte aos guias e aos simulados antes de tentar esta |
