# Simulado P2 — Compiladores

**Tempo sugerido:** 2h · **Total:** 100 pontos · **Sem consulta.**
Gabarito em `gabarito.md` (só abra depois de terminar).

Base: `guia.md` (tradução dirigida pela sintaxe, código intermediário, semântica, ambiente de execução).
Não sei o formato real da P2; este simulado cobre o que o conteúdo programático indica.

Numere as instruções de backpatching a partir de **100**.

---

## Questão 1 (8 pts): S-atribuída × L-atribuída

Para cada regra abaixo, diga se o atributo herdado respeita a regra de **L-atribuída** e justifique. Diga também se uma definição com **apenas** aquela regra seria **S-atribuída**.

a) `A → B C D { D.h = B.s + C.s }`
b) `A → B C { B.h = A.h ; C.h = B.s }`
c) `A → B C { B.h = C.s }`
d) `A → B C D { C.h = D.s + A.h }`
e) `A → B C { A.s = B.s * C.s }`

---

## Questão 2 (10 pts): Tradução top-down

Gramática (já sem recursão à esquerda), com `h` herdado e `s` sintetizado:

```
E  → T {E'.h = T.val} E' {E.val = E'.s}
E' → + T {E'1.h = E'.h + T.val} E'1 {E'.s = E'1.s}
E' → ε {E'.s = E'.h}
T  → F {T'.h = F.val} T' {T.val = T'.s}
T' → * F {T'1.h = T'.h * F.val} T'1 {T'.s = T'1.s}
T' → ε {T'.s = T'.h}
F  → const {F.val = const.lexval}
```

a) (7 pts) Calcule `E.val` para `2 + 3 * 4 * 2`, mostrando o `h` e o `s` de cada `E'` e `T'` usado.
b) (3 pts) Por que, nessa gramática, o valor parcial precisa de um atributo **herdado**?

---

## Questão 3 (10 pts): AST e DAG

Expressão: `(x * y) + (x * y) / z`

a) (3 pts) Desenhe a **AST**.
b) (3 pts) Desenhe o **DAG**.
c) (2 pts) Quantos nós internos tem cada um?
d) (2 pts) Escreva o código de 3 endereços **a partir do DAG**, sem repetir a multiplicação.

---

## Questão 4 (6 pts): Código de 3 endereços

Gere o código de 3 endereços para:

```
r = (a - b) * (c + d) - e / f
```

---

## Questão 5 (12 pts): Comandos em 3 endereços

```
s = 0;
i = 1;
while (i <= n) {
    if (i < 5) s = s + i; else s = s - i;
    i = i + 1;
}
```

Gere o código de 3 endereços. Use o `while` com **teste invertido** e o `if-else` no formato de **dois desvios** (`if ... goto` seguido de `goto`).

---

## Questão 6 (16 pts): Backpatching e curto-circuito

Gramática:

```
B → B1 or M C | B1 and M C | C
C → not C1 | ( B ) | E1 rel E2
```

Expressão: `not (a < b) or (c < d and e < f)`

a) (8 pts) Gere as instruções (a partir de 100), mostrando `listav` e `listaf` de cada subexpressão e cada `corrigir`/`merge` aplicado.
b) (3 pts) Escreva `listav` e `listaf` finais.
c) (3 pts) Use a expressão em `if (expr) x = 1;` e escreva o código completo com todos os destinos preenchidos.
d) (2 pts) Se `a < b` for **falso**, quais instruções são executadas? Isso é curto-circuito? Por quê?

---

## Questão 7 (10 pts): Análise semântica

Regras da linguagem:

- `int` e `double` em aritmética: o `int` é convertido para `double`.
- Atribuição `int → double`: converte. `double → int`: converte **com advertência**.
- `string` só em atribuição e comparação com outra `string`.

Declarações: `int a; double d; string s;`

Para cada comando, diga se é **OK**, **OK com conversão** (onde), **advertência** ou **erro**:

a) `d = a * 2 + d / 4;`
b) `a = d;`
c) `s = a + s;`
d) `a = a / 2;`
e) `d = s;`

---

## Questão 8 (10 pts): Pilha de execução

```c
int soma(int n) {
    if (n == 0) return 0;
    return n + soma(n - 1);
}
int main() {
    int x;
    x = soma(2);
    return 0;
}
```

Convenção de 32 bits (parâmetros na **pilha**, `push ebp; mov ebp, esp`). O `ebp` de `main` vale **1000**, `main` tem só a variável `x` (4 bytes) e cada valor ocupa 4 bytes.

a) (2 pts) Quantos registros de ativação existem no ponto mais fundo da recursão?
b) (5 pts) Desenhe a pilha nesse ponto, de 1000 para baixo, indicando `x`, os parâmetros, os endereços de retorno e os `ebp` salvos.
c) (3 pts) Qual o valor de `ebp` em cada chamada e em que endereço fica `n` em cada uma?

---

## Questão 9 (8 pts): Coleta de lixo

```
raiz r1 → A       raiz r2 → D
A → B     D → B     B → C
E → F     F → E     (E e F não são apontados por raiz nenhuma)
```

a) (3 pts) Mostre o **contador de referências** de cada objeto.
b) (3 pts) Faça `r2 = null` e depois `r1 = null`. O que o **Reference Counting** libera? O que sobra?
c) (2 pts) O que o **Mark and Sweep** libera no estado inicial?

---

## Questão 10 (10 pts): Fluxo completo

`double x; int a;` Considere o comando `x = a + 2;`

Mostre o resultado de cada fase: (a) **léxica** (tokens), (b) **sintática** (AST), (c) **semântica** (AST com conversões), (d) **código intermediário** (3 endereços).
