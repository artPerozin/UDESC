# Gabarito — Simulado P1

Os trechos de código das questões 2 a 7 foram compilados e executados para conferir as saídas.
As demais respostas (gramáticas, tabelas) conferi à mão.

---

## Questão 1

**a)**

| Etapa | Programa | Entrada → saída |
|---|---|---|
| Pré-processamento | `cpp` | `prog.c` → `prog.i` (expande `#include` e macros) |
| Compilação | `cc1` | `prog.i` → `prog.s` (assembly) |
| Montagem | `as` | `prog.s` → `prog.o` (código objeto) |
| Ligação | `ld` (editor de ligação) | `prog.o` + bibliotecas/outros `.o` → `prog` (executável) |

**b)**
- **AOT:** o programa inteiro é traduzido para código de máquina **antes** de executar (gcc/C).
- **Interpretação:** lê e executa instrução por instrução **durante** a execução, sem gerar executável (CPython, shell).
- **JIT:** traduz bytecode para código nativo **durante** a execução, geralmente só trechos muito usados (JVM HotSpot, V8).

---

## Questão 2

| Tipo | Onde | Fase | Por que as anteriores não pegam |
|---|---|---|---|
| **Léxico** | `3total` | scanner | Não casa com nenhum token: não é número nem identificador (identificador não começa com dígito) |
| **Sintático** | `for (i = 0; i <= 4; i++` sem `)` | parser | Todos os tokens são válidos; o erro é a **ordem** (falta `)`), só visível com a gramática |
| **Semântico** | `k = v[i] + 1;` | analisador semântico | `k` não foi declarada; só a tabela de símbolos sabe disso, e a estrutura da atribuição é válida |
| **Execução** | `i <= 4` com `v[4]` | execução | `v` tem índices 0 a 3; acessar `v[4]` é comportamento indefinido, e C não checa limites em compilação |

O gcc confirma: `error: 'k' undeclared`.

---

## Questão 3

**a)**

| Item | Área | Escopo |
|---|---|---|
| `g` | estática | global |
| `a` | pilha | local |
| `s` | estática | local |
| `l` | pilha | local |
| `p` | pilha (o ponteiro) | local |
| `*p` | **heap** (o `int` alocado) | n/a (objeto, não nome) |

**b)** Saída: **34**.
- `f(1)`: `l = 1 + 10 = 11`, `s = 0 + 11 = 11` ⇒ retorna 11 ⇒ `*p = 11`.
- `f(2)`: `l = 2 + 10 = 12`, `s = 11 + 12 = 23` ⇒ retorna 23 ⇒ `*p = 11 + 23 = 34`.

**c)** **Escopo** é onde o nome é visível (decidido pelo texto: `s` só é visível em `f`). **Tempo de vida** é quando o objeto existe na memória (`s` existe do início ao fim do programa e preserva o valor entre chamadas).

---

## Questão 4

**a)**
- **Léxico:** `f` enxerga o `x` **global** (5). `g()` retorna `5 + 20` = **25**.
- **Dinâmico:** `f` usa o `x` mais recente na cadeia de chamadas, o de `g` (20). `g()` retorna `20 + 20` = **40**.

Rodando em C: **25**.

**b)** C usa escopo **léxico**. Escopo dinâmico: LISP original (LISP 1.5), Emacs Lisp antigo, Bash, Perl 4 (`local`).

---

## Questão 5

**a)** Saída: **`1 99 sx`**.

| Linha | Efeito no chamador |
|---|---|
| `a = a + 1` | nenhum: `a` é cópia de um `int` |
| `v[0] = 99` | **afeta**: `v` copia a referência, ainda aponta para o mesmo array |
| `v = new int[]{7}` | nenhum: troca só a cópia local da referência |
| `sb.append("x")` | **afeta**: muda o mesmo objeto (`"sx"`) |
| `sb = new StringBuilder("novo")` | nenhum: troca só a cópia local |

**b)** **Por valor, sempre.** Para objetos e arrays, o valor copiado é a **referência**. Por isso mudar o objeto apontado é visível, mas reatribuir o parâmetro não.

---

## Questão 6

**a)** `x.f()` imprime **`B.f`**; `x.g()` imprime **`A.g`**. (Conferido executando.)

**b)** `x.f()` usa vínculo **dinâmico**: o método vem do **objeto real** (`B`) em tempo de execução (via tabela virtual). `x.g()` é `static`: o vínculo é **estático**, decidido na compilação pelo **tipo declarado** (`A`). Métodos `static` são ocultados (*hiding*), não sobrescritos.

---

## Questão 7

```
.limit stack 2
.limit locals 5

iload_1        ; pilha: a                      (1)
iload_2        ; pilha: a b                    (2)
iadd           ; pilha: a+b                    (1)
iconst_2       ; pilha: a+b 2                  (2)
imul           ; pilha: (a+b)*2                (1)
iload_3        ; pilha: (a+b)*2 c              (2)
isub           ; pilha: (a+b)*2 - c            (1)
istore 4       ; r = topo                      (0)
```

- `.limit stack 2` (profundidade máxima = 2). `.limit locals 5` (posições 0 a 4).
- Para `istore` na posição 4 usa-se `istore 4`, pois só existem as formas curtas `istore_0` a `istore_3`.
- Testado com a=1, b=2, c=3: `(1+2)*2-3` = 3, resultado conferido ao rodar no Jasmin.

---

## Questão 8

**a)**
- `numero = [0-9]+ ( "." [0-9]+ )?`
- `id = [a-zA-Z_] [a-zA-Z0-9_]*`

**b)** AFD de número:

```
        dig            dig
  ┌──────────┐    ┌──────────┐
  ▼          │    ▼          │
 (q0)─dig─►((q1))─"."─►(q2)─dig─►((q3))
              ▲ └─dig─┘            └─dig─┘ (laço em q1 e em q3)
```

Estados: `q0` inicial; `q1` final (parte inteira); `q2` (após o ponto, ainda não aceita); `q3` final (parte decimal).
Transições: `q0 -dig→ q1`; `q1 -dig→ q1`; `q1 -.→ q2`; `q2 -dig→ q3`; `q3 -dig→ q3`.

**c)**
- `12.50`: `q0→q1→q1→q2→q3→q3` termina em `q3` (final) ⇒ **aceita**.
- `3.`: termina em `q2` (não final) ⇒ **rejeita**.
- `.5`: de `q0` com `.` não há transição ⇒ **rejeita**.

---

## Questão 9

**a)** Duas árvores para `id + id * id`:

```
   E                    E
 / | \                / | \
E  +  E              E  *  E
|    / | \          / | \   |
id  E  *  E         E  +  E  id
    |     |         |     |
    id    id        id    id
```
Árvore 1: `id + (id * id)`. Árvore 2: `(id + id) * id`. Duas árvores para a mesma frase ⇒ **ambígua**.

**b)**
```
E → E + T | T
T → T * F | F
F → id
```
`*` fica mais fundo na árvore (em `T`), então é aplicado primeiro. A recursão à esquerda dá associatividade à esquerda.

**c)** Preserva a **árvore 1**: `id + (id * id)`, a que respeita a precedência de `*` sobre `+`.

---

## Questão 10

**a) Itens LR(0)**

| Estado | Itens |
|---|---|
| I0 | `S'→.S`, `S→.aSb`, `S→.c` |
| I1 = goto(I0,S) | `S'→S.` |
| I2 = goto(I0,a) = goto(I2,a) | `S→a.Sb`, `S→.aSb`, `S→.c` |
| I3 = goto(I0,c) = goto(I2,c) | `S→c.` |
| I4 = goto(I2,S) | `S→aS.b` |
| I5 = goto(I4,b) | `S→aSb.` |

**b)** `FOLLOW(S) = { $, b }` (`$` por ser símbolo inicial, `b` por `S → a S b`).

**c) Tabela SLR(1)**

| Estado | a | b | c | $ | S |
|---|---|---|---|---|---|
| 0 | s2 | | s3 | | 1 |
| 1 | | | | acc | |
| 2 | s2 | | s3 | | 4 |
| 3 | | r2 | | r2 | |
| 4 | | s5 | | | |
| 5 | | r1 | | r1 | |

Reduções só nas colunas de `FOLLOW(S) = {b, $}` (SLR). Sem conflitos.

**d) Simulação de `a c b $`**

| Pilha | Entrada | Ação |
|---|---|---|
| 0 | a c b $ | s2 |
| 0 a 2 | c b $ | s3 |
| 0 a 2 c 3 | b $ | r2 (`S→c`), desempilha 1, goto(2,S)=4 |
| 0 a 2 S 4 | b $ | s5 |
| 0 a 2 S 4 b 5 | $ | r1 (`S→aSb`), desempilha 3, goto(0,S)=1 |
| 0 S 1 | $ | **aceita** |

---

## Questão 11

**a)** **Não.** As duas primeiras produções começam com o mesmo prefixo `if B then C`: com o símbolo `if` na entrada o parser não sabe qual escolher (**FIRST** das duas alternativas coincide). Precisa de **fatoração à esquerda**.

**b)**
```
C  → if B then C C' | x
C' → else C | ε
B  → b
```

**c)**

| | FIRST | FOLLOW |
|---|---|---|
| C | { if, x } | { else, $ } |
| C' | { else, ε } | { else, $ } |
| B | { b } | { then } |

`FOLLOW(C)`: `$` (símbolo inicial); `FIRST(C') = else` (em `if B then C C'`); e como `C'` anula, também `FOLLOW(C)` herda de si mesmo. `FOLLOW(C') = FOLLOW(C)`, pois `C'` está no fim de `C → ... C C'`.

**d)**

| | if | then | else | x | b | $ |
|---|---|---|---|---|---|---|
| C | `C→if B then C C'` | | | `C→x` | | |
| C' | | | **`C'→else C`** e **`C'→ε`** | | | `C'→ε` |
| B | | | | | `B→b` | |

A célula `[C', else]` tem **duas** produções ⇒ **não é LL(1)**. Causa: a gramática é **ambígua** (o *dangling else*). Em `if B then if B then x else x`, o `else` pode casar com qualquer `if`. Como `else ∈ FOLLOW(C')`, `C' → ε` também entra na coluna `else`. Resolução usual: escolher `C' → else C` (casa com o `if` mais próximo).

---

## Questão 12

**a)**
- **LR(0):** reduz sempre que o estado tem item completo, **sem olhar a entrada**. Preenche a linha inteira com a redução (gera conflitos facilmente).
- **SLR(1):** reduz `A → α` só se o próximo símbolo estiver em **FOLLOW(A)** (informação global da gramática).
- **LALR(1):** usa o **lookahead específico daquele estado** (calculado como no LR(1)), mais preciso que FOLLOW.

**b)** Poder: **LR(0) ⊂ SLR(1) ⊂ LALR(1) ⊂ LR(1)**. O LALR parte do autômato LR(1) e **mescla estados com o mesmo núcleo** (mesmos itens LR(0)), unindo seus lookaheads. Fica com o mesmo número de estados do SLR/LR(0) (tabela pequena) e quase o poder do LR(1). A mescla pode introduzir conflitos reduce/reduce que o LR(1) canônico não teria.

---

### Pontuação

| Faixa | Leitura |
|---|---|
| ≥ 80 | pronto para a P1 / substitutiva |
| 60–79 | reforçar os tópicos em que perdeu pontos (veja `guia.md`) |
| < 60 | refazer as questões 8–12 (léxico e parsing), que valem 52 pontos |
