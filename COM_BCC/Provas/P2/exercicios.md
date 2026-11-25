# Exercícios P2 — Compiladores

Tente resolver **antes** de abrir a resposta. Teoria em `guia.md`.
Numeração de instruções nos exercícios de backpatching começa em **100**.

---

## Parte A — Definição dirigida pela sintaxe

### A1. Árvore anotada
Use as regras da calculadora (E, T, F com `.val`). Anote a árvore de `(2 + 3) * 4` e dê o valor impresso.

<details><summary>Resposta</summary>

`F.val=2`, `F.val=3` → `T.val=2`, `T.val=3` → `E.val(2+3)=5` → `F.val=5` (pelos parênteses: `F → (E)`) → `T.val = 5 * 4 = 20` (com `F.val=4`) → `E.val=20` → imprime **20**.
</details>

### A2. Sintetizado ou herdado?
Na tradução top-down, classifique: `E'.h`, `E'.s`, `T.val`, `F.val`.

<details><summary>Resposta</summary>

- `E'.h` — **herdado** (vem do irmão à esquerda `T`).
- `E'.s` — **sintetizado** (devolvido ao pai).
- `T.val`, `F.val` — **sintetizados** (calculados a partir dos filhos).
</details>

### A3. S-atribuída ou L-atribuída?
Para cada regra, diga se o atributo é permitido numa definição **L-atribuída** (e se a definição é S-atribuída):

1. `A → B C { C.h = B.s }`
2. `A → B C { B.h = C.s }`
3. `A → B C { A.s = B.s + C.s }`
4. `A → B C { C.h = A.h }`

<details><summary>Resposta</summary>

1. L-atribuída: `C.h` depende só de `B`, que está à **esquerda**. Não é S (tem herdado).
2. **Não** é L-atribuída: `B.h` depende de `C`, à **direita**.
3. S-atribuída (só sintetizado), logo também L.
4. L-atribuída: herdado de `C` depende do herdado do pai `A`. Não é S.
</details>

### A4. Tradução top-down
Com as regras da seção 3 do guia, calcule `E.val` para `2 * 3 + 4`, mostrando `h` e `s` de `T'` e `E'`.

<details><summary>Resposta</summary>

- `T → F T'`: `F.val=2`, `T'.h=2`.
- `T' → * F T'1`: `T'1.h = 2*3 = 6`; `T'1 → ε` ⇒ `T'1.s = 6` ⇒ `T'.s = 6` ⇒ `T.val = 6`.
- `E'.h = 6`. `E' → + T E'1`: `T.val = 4` (`F=4`, `T'.h=4`, `T'.s=4`); `E'1.h = 6 + 4 = 10`; `E'1 → ε` ⇒ `E'1.s = 10` ⇒ `E'.s = 10`.
- `E.val = 10`.
</details>

### A5. Conceitual
Por que, depois de eliminar a recursão à esquerda, precisamos de atributos **herdados** para calcular expressões?

<details><summary>Resposta</summary>

Em `E → E + T`, o valor da esquerda é filho do nó e o cálculo é sintetizado. Com `E → T E'`, o operando esquerdo (`T`) fica **irmão** de `E'`, que processa o resto. O valor parcial acumulado precisa **descer** para `E'` (`E'.h`), e o resultado final **sobe** (`E'.s`). É informação fluindo da esquerda para a direita, ou seja, herdado.
</details>

---

## Parte B — AST e DAG

### B1. AST
Desenhe a AST de `a + b * (c - d)`.

<details><summary>Resposta</summary>

```
      +
     / \
    a   *
       / \
      b   -
         / \
        c   d
```
Os parênteses não aparecem.
</details>

### B2. DAG
Desenhe o DAG de `(b - c) * a + (b - c) * d` e diga quantos nós internos tem (sem contar folhas).

<details><summary>Resposta</summary>

Nó `(b - c)` único, compartilhado por **dois** pais `*`; os dois `*` (um com `a`, outro com `d`) e o `+` raiz. Nós internos: `-`, `*`, `*`, `+` = **4** (na AST seriam 5).
</details>

---

## Parte C — Código de 3 endereços

### C1. Expressão
Gere código para `x = a * b + c * (d + e)`.

<details><summary>Resposta</summary>

```
t1 = a * b
t2 = d + e
t3 = c * t2
t4 = t1 + t3
x  = t4
```
</details>

### C2. If-else
Traduza (formato "dois desvios" do slide):

```
if (x > 0) y = 1; else y = 2;
```

<details><summary>Resposta</summary>

```
      if x > 0 goto L1
      goto L2
L1:   y = 1
      goto L3
L2:   y = 2
L3:
```
</details>

### C3. While com teste invertido
Traduza usando o teste invertido (1 desvio a menos):

```
i = 0;
while (i < n) { s = s + i; i = i + 1; }
```

<details><summary>Resposta</summary>

```
      i = 0
L1:   if i >= n goto L3
      s = s + i
      i = i + 1
      goto L1
L3:
```
</details>

### C4. Escreva as regras
Escreva a regra semântica (estilo do slide 93) para `E → E1 - T`.

<details><summary>Resposta</summary>

```
E → E1 - T { E.local = novoTemporario();
             E.cod = E1.cod ++ T.cod ++ gerar(E.local = E1.local - T.local) }
```
</details>

---

## Parte D — Expressões booleanas e backpatching

### D1. `and`
Gere o código e as listas para `a < b and c < d`.

<details><summary>Resposta</summary>

```
100: if a < b goto _     listav1={100}
101: goto _              listaf1={101}
     M.label = 102
102: if c < d goto _     listav2={102}
103: goto _              listaf2={103}
```
`and`: `corrigir({100}, 102)`, então 100 desvia para 102. **`listav = {102}`**, **`listaf = merge({101},{103}) = {101,103}`**.

```
100: if a < b goto 102
101: goto _(F)
102: if c < d goto _(V)
103: goto _(F)
```
</details>

### D2. Combinação
Para `a < b and (c < d or e < f)`, dê o código e as listas finais.

<details><summary>Resposta</summary>

```
100: if a < b goto _     C1: listav={100}, listaf={101}
101: goto _
     M1.label = 102
102: if c < d goto _     listav={102}, listaf={103}
103: goto _
     M2.label = 104
104: if e < f goto _     listav={104}, listaf={105}
105: goto _
```
- `or` interno: `corrigir({103}, 104)`; `listav = {102, 104}`, `listaf = {105}`.
- `and` externo: `corrigir({100}, 102)`; `listaf = merge({101}, {105}) = {101, 105}`, `listav = {102, 104}`.

Código final:
```
100: if a < b goto 102
101: goto _(F)
102: if c < d goto _(V)
103: goto 104
104: if e < f goto _(V)
105: goto _(F)
```
</details>

### D3. `while`
Gere código para `while (a < b) x = x + 1;` e diga como se chega em cada `corrigir`.

<details><summary>Resposta</summary>

`M1.label = 100` (teste). Teste: 100 `if a < b goto _`, 101 `goto _`. `M2.label = 102` (corpo): 102 `x = x + 1`. Depois `gerar(goto 100)` = 103.
`corrigir(listav={100}, 102)`; `corrigir(listaf={101}, 104)` (próxima instrução depois do laço).

```
100: if a < b goto 102
101: goto 104
102: x = x + 1
103: goto 100
104:
```
</details>

### D4. Curto-circuito
Em `if (p != 0 and 10 / p > 1)`, por que o curto-circuito é essencial?

<details><summary>Resposta</summary>

Se `p == 0`, a primeira condição é falsa e o `and` já é falso, então o código **desvia sem executar** `10 / p`, evitando divisão por zero. Sem curto-circuito (avaliando as duas), haveria erro em tempo de execução.
</details>

---

## Parte E — Análise semântica

### E1. Verificação de tipos
Com `var a, b: integer; s: string;`, use as regras do slide 102 (tipos devem ser **iguais**) em:

1. `a + b`
2. `a + s`
3. `a * 3`

<details><summary>Resposta</summary>

1. `integer + integer` ⇒ `integer`. OK.
2. `integer + string` ⇒ tipos diferentes ⇒ `error()`.
3. `a` é `integer` e `3` é `constInt` ⇒ `integer`. OK.
</details>

### E2. Coerção
Com `x: double`, `n: int`, o que o analisador semântico faz em `x = n / 2 + 1.5` se o tipo de `/` entre inteiros é inteiro? E em `n = x`?

<details><summary>Resposta</summary>

`n / 2` é `int`; ao somar com `1.5` (`double`), o `int` é **convertido**: `intToDouble(n / 2) + 1.5` ⇒ `double`; atribuir a `x` (`double`) é válido. Em `n = x`, atribuir `double` a `int` perde informação: no trabalho isso gera **conversão com advertência** (`DoubleInt`). Em outras linguagens pode ser erro.
</details>

### E3. Conceitual
Qual a diferença entre análise **sintática** e **semântica**? Dê um erro de cada que o outro não pegaria.

<details><summary>Resposta</summary>

Sintática: verifica a **forma** (tokens na ordem da gramática). Semântica: verifica o **sentido** (declarações, tipos). Erro sintático: `x = (1 + ;`. Erro semântico: `x = y + 1;` com `y` não declarada. É sintaticamente válido, mas a tabela de símbolos não tem `y`.
</details>

---

## Parte F — Ambiente em tempo de execução

### F1. Memória
Classifique em estática, pilha ou heap: variável global; `int x;` local; `static int c;` dentro de função; `malloc(10)`; parâmetro de função.

<details><summary>Resposta</summary>

Global: **estática**. `int x;` local: **pilha**. `static int c;`: **estática** (escopo local, vida estática). `malloc(10)`: **heap**. Parâmetro: **pilha** (no registro de ativação).
</details>

### F2. `static`
```c
int foo(int n) { static int x = 0; x++; return x + n; }
```
O que retornam `foo(3)`, `foo(3)` e `foo(10)` em sequência?

<details><summary>Resposta</summary>

`x` é estático e persiste: 1ª chamada `x=1` ⇒ **4**; 2ª `x=2` ⇒ **5**; 3ª `x=3` ⇒ **13**.
</details>

### F3. Pilha recursiva
Em `fat(4)` (n ≤ 1 retorna 1), quantos registros de ativação existem no ponto mais fundo, contando `main`? Em 32 bits, onde ficam o parâmetro `n` e o endereço de retorno em relação ao `ebp`?

<details><summary>Resposta</summary>

`main`, `fat(4)`, `fat(3)`, `fat(2)`, `fat(1)` ⇒ **5** registros. Em cada chamada: `n` em `[ebp+8]`, endereço de retorno em `[ebp+4]`, `ebp` anterior em `[ebp+0]`.
</details>

### F4. 32 × 64 bits
Por que o código de 64 bits do slide faz `mov DWORD PTR [rbp-4], edi` e o de 32 bits lê direto de `[ebp+8]`?

<details><summary>Resposta</summary>

Em 32 bits o parâmetro é passado na **pilha**, então a função o lê de `[ebp+8]`. Em 64 bits o primeiro parâmetro vem em um **registrador** (`edi`); a função o copia para uma posição local (`[rbp-4]`) para poder usá-lo depois (inclusive após outras chamadas).
</details>

### F5. Coletor de lixo
Dois objetos A e B se referenciam mutuamente e nenhuma variável aponta para eles. Reference Counting libera? E Mark and Sweep?

<details><summary>Resposta</summary>

**Reference Counting não libera**: cada um mantém contador 1 (referência circular), e nunca chega a 0 (vazamento). **Mark and Sweep libera**: partindo das raízes, A e B não são alcançados, ficam sem marca e são varridos.
</details>

---

## Parte G — Mistos (estilo prova)

### G1.
Dada a produção `S → id = E`, escreva a regra que gera código de 3 endereços e gere o código para `z = (a + b) * c`.

<details><summary>Resposta</summary>

Regra: `S → id = E { S.cod = E.cod ++ gerar(id.lexval = E.local) }`.
```
t1 = a + b
t2 = t1 * c
z  = t2
```
</details>

### G2.
Para `if (a < b or c < d) x = 1;`, gere o código completo.

<details><summary>Resposta</summary>

```
100: if a < b goto _     listav1={100}, listaf1={101}
101: goto 102
102: if c < d goto _     listav2={102}, listaf2={103}
103: goto _
```
`or`: `listav = {100, 102}`, `listaf = {103}`. O `then` começa em 104 (`M.label`): `corrigir({100,102}, 104)`; `S`: 104 `x = 1`; falsa vai para a instrução seguinte (105): `corrigir({103}, 105)`.

```
100: if a < b goto 104
101: goto 102
102: if c < d goto 104
103: goto 105
104: x = 1
105:
```
</details>

### G3. Fluxo completo
Descreva o caminho de `x = a + 2` até o código de 3 endereços, citando as fases.

<details><summary>Resposta</summary>

1. **Léxico:** tokens `id(x) = id(a) + num(2)`.
2. **Sintático:** árvore de derivação / AST `=(x, +(a, 2))`.
3. **Semântico:** consulta a tabela de símbolos (`x`, `a` declarados?) e tipos. Se `x` e `a` são `double`, insere `intToDouble(2)`.
4. **Código intermediário:**
```
t1 = a + 2.0
x  = t1
```
</details>
