# Gabarito — Simulado P2

Resolvi à mão e conferi as contas duas vezes. Nada aqui foi executado (são gramáticas e pilhas). Se algo divergir do que o professor ensinou, vale o professor.

---

## Questão 1

| | L-atribuída? | S-atribuída? | Justificativa |
|---|---|---|---|
| a | **Sim** | Não | `D.h` depende de `B` e `C`, ambos à **esquerda** de `D` |
| b | **Sim** | Não | `B.h` vem do herdado do pai; `C.h` vem de `B`, à esquerda |
| c | **Não** | Não | `B.h` depende de `C`, à **direita** |
| d | **Não** | Não | `C.h` depende de `D`, à **direita** (mesmo que `A.h` seja permitido) |
| e | Sim | **Sim** | Só tem atributo sintetizado (`A.s`); não há herdado a violar |

---

## Questão 2

**a)** `2 + 3 * 4 * 2` = **26**.

| Passo | Cálculo |
|---|---|
| `T → F T'` (o `2`) | `F.val=2`, `T'.h=2`; `T' → ε` ⇒ `T'.s=2` ⇒ `T.val=2` |
| `E'.h = T.val` | `E'.h = 2` |
| `E' → + T E'1`, `T` = `3 * 4 * 2` | `F.val=3`, `T'.h=3` |
| `T' → * F T'1` (`*4`) | `T'1.h = 3*4 = 12` |
| `T'1 → * F T'2` (`*2`) | `T'2.h = 12*2 = 24` |
| `T'2 → ε` | `T'2.s = 24` ⇒ `T'1.s = 24` ⇒ `T'.s = 24` ⇒ `T.val = 24` |
| `E'1.h = E'.h + T.val` | `E'1.h = 2 + 24 = 26` |
| `E'1 → ε` | `E'1.s = 26` ⇒ `E'.s = 26` |
| `E.val = E'.s` | **26** |

**b)** Depois de tirar a recursão à esquerda, o operando esquerdo (`T`) é **irmão** de `E'`, e não filho. O valor acumulado até ali precisa **descer** para `E'` (herdado, `E'.h`) e o resultado final **sobe** (sintetizado, `E'.s`). A informação flui da esquerda para a direita.

---

## Questão 3

**a) AST** (`x*y` aparece duas vezes):

```
        +
      /   \
     *     /
    / \   / \
   x   y *   z
        / \
       x   y
```

**b) DAG** (`x*y` é **um só nó**, com dois pais):

```
        +
       / \
      |   /
      |  / \
      | /   z
      *
     / \
    x   y
```
`+` tem como filhos o nó `*` e o nó `/`; o `/` tem como filhos o **mesmo** nó `*` e `z`.

**c)** AST: **4** nós internos (`+`, `*`, `/`, `*`). DAG: **3** (`+`, `/`, `*`).

**d)**
```
t1 = x * y
t2 = t1 / z
t3 = t1 + t2
```

---

## Questão 4

```
t1 = a - b
t2 = c + d
t3 = t1 * t2
t4 = e / f
t5 = t3 - t4
r  = t5
```
Cada operador gera um temporário e uma instrução; a ordem segue a redução (operandos mais internos primeiro).

---

## Questão 5

```
      s = 0
      i = 1
L1:   if i > n goto L5
      if i < 5 goto L2
      goto L3
L2:   s = s + i
      goto L4
L3:   s = s - i
L4:   i = i + 1
      goto L1
L5:
```
- `while` com teste **invertido**: sai (`goto L5`) se `i > n`, e o corpo segue direto.
- `if-else` com dois desvios: `if cond goto L2` / `goto L3` (else).
- O `goto L4` ao fim do `then` pula o `else`.
- Aceita-se `s = s + i` direto (o slide usa `f = f * n`); usar temporários (`t1 = s + i; s = t1`) também vale.

---

## Questão 6

**a)** Subexpressões e instruções:

| Subexpr | Instruções | listav | listaf |
|---|---|---|---|
| `a < b` | 100: `if a<b goto _`<br>101: `goto _` | {100} | {101} |
| `not (a < b)` | (nenhuma nova) | **{101}** (= listaf de `a<b`) | **{100}** (= listav de `a<b`) |
| `or` → `M1.label = 102` | | | |
| `c < d` | 102: `if c<d goto _`<br>103: `goto _` | {102} | {103} |
| `and` → `M2.label = 104` | | | |
| `e < f` | 104: `if e<f goto _`<br>105: `goto _` | {104} | {105} |

Aplicações:
1. `not`: troca as listas ⇒ `listav = {101}`, `listaf = {100}`.
2. `or`: `corrigir(listaf do 1º operando = {100}, 102)`; a instrução 100 passa a `goto 102`.
3. `and` interno: `corrigir(listav de c<d = {102}, 104)`; a 102 passa a `goto 104`.
   `listaf = merge({103}, {105}) = {103, 105}`; `listav = {104}`.
4. `( ... )`: copia as listas.
5. `or` externo: `listav = merge({101}, {104}) = {101, 104}`; `listaf = {103, 105}`.

**b)** `listav = {101, 104}` · `listaf = {103, 105}`.

**c)** `if (...) x = 1;` com `M.label = 106` para o `then` e próxima instrução = 107:
`corrigir({101,104}, 106)`; `corrigir({103,105}, 107)`.

```
100: if a < b goto 102
101: goto 106
102: if c < d goto 104
103: goto 107
104: if e < f goto 106
105: goto 107
106: x = 1
107:
```

**d)** Se `a < b` é falso: executa 100 (não desvia), cai na 101 e vai para **106** (`x = 1`). As instruções 102 a 105 **não são executadas**. É **curto-circuito**: `not(a<b)` já é verdadeiro, então o `or` está decidido e `(c<d and e<f)` nem é avaliado. Se `a < b` é verdadeiro, 100 desvia para 102 e o segundo operando é testado.

---

## Questão 7

| | Resultado | Explicação |
|---|---|---|
| a | **OK com conversões** | `a * 2` é `int`; `d / 4`: o `4` vira `double`; na soma `int + double`, `a*2` vira `double`; atribuir `double` a `d`: ok. Fica `d = intToDouble(a*2) + d / intToDouble(4)` |
| b | **Advertência** | `double → int` (`DoubleInt`): converte, perdendo informação |
| c | **Erro** | `int + string`: `string` só em atribuição/comparação com outra `string` |
| d | **OK** | `int / int` ⇒ `int`; sem conversão |
| e | **Erro** | atribuir `string` a `double` |

---

## Questão 8

**a)** **4** registros: `main`, `soma(2)`, `soma(1)`, `soma(0)`.

**b)** Pilha (endereços decrescem, 32 bits):

```
1000  ebp salvo de main   ← ebp de main = 1000
 996  x                    (ebp-4)
 992  n = 2                ← parâmetro de soma(2)
 988  ret (volta p/ main)
 984  ebp salvo (1000)     ← ebp de soma(2) = 984
 980  n = 1                ← parâmetro de soma(1)
 976  ret (volta p/ soma(2))
 972  ebp salvo (984)      ← ebp de soma(1) = 972
 968  n = 0                ← parâmetro de soma(0)
 964  ret (volta p/ soma(1))
 960  ebp salvo (972)      ← ebp de soma(0) = 960
```

**c)**

| Chamada | `ebp` | `n` (em `ebp+8`) |
|---|---|---|
| `main` | 1000 | n/a (`x` em 996) |
| `soma(2)` | 984 | **992** |
| `soma(1)` | 972 | **980** |
| `soma(0)` | 960 | **968** |

Em cada quadro: `ebp+8` parâmetro, `ebp+4` endereço de retorno, `ebp+0` `ebp` anterior. A mesma estrutura do `fat(3)` dos slides.

---

## Questão 9

**a)**

| Objeto | Contador | Quem aponta |
|---|---|---|
| A | 1 | r1 |
| D | 1 | r2 |
| B | 2 | A e D |
| C | 1 | B |
| E | 1 | F |
| F | 1 | E |

**b)**
- `r2 = null`: D vai a 0 e é **liberado**; isso decrementa B para 1, que **continua vivo** (A ainda aponta).
- `r1 = null`: A vai a 0 e é **liberado** ⇒ B vai a 0 e é **liberado** ⇒ C vai a 0 e é **liberado**.
- **Sobram E e F**: formam um ciclo, cada um com contador 1, e **nunca são liberados** (vazamento de memória).

**c)** Marca a partir das raízes: A, D, B, C. Não alcança E nem F, então a varredura **libera E e F**. O Mark and Sweep trata o ciclo, ao custo de **suspender o programa** durante a coleta.

---

## Questão 10

**(a) Léxica:** `id(x)  =  id(a)  +  num(2)  ;`

**(b) Sintática (AST):**
```
    =
   / \
  x   +
     / \
    a   2
```

**(c) Semântica:** consulta a tabela de símbolos (`x: double`, `a: int`; ambos declarados). `a + 2` é `int + int` ⇒ `int`. Atribuir `int` a `double`: insere conversão (sem advertência).
```
    =
   / \
  x   intToDouble
          |
          +
         / \
        a   2
```

**(d) Código intermediário:**
```
t1 = a + 2
t2 = intToDouble(t1)
x  = t2
```

---

### Pontuação

| Faixa | Leitura |
|---|---|
| ≥ 80 | pronto |
| 60–79 | reforçar os tópicos com perda (`guia.md`, seção correspondente) |
| < 60 | refazer as questões 5 e 6 (3 endereços e backpatching), que valem 28 pontos, e `exercicios.md` |
