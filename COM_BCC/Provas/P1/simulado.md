# Simulado P1 — Compiladores

**Tempo sugerido:** 2h · **Total:** 100 pontos · **Sem consulta.**
Gabarito em `gabarito.md` (só abra depois de terminar).

Base: conteúdo da `revisao/` (fases, escopo, memória, tipos, Jasmin, gramáticas, parsing).
Cada questão é **nova**, não é cópia das da revisão.

---

## Questão 1 (6 pts): Do código ao executável

a) (3 pts) Liste as etapas para transformar `prog.c` em executável. Para cada uma, dê o programa responsável e o arquivo de saída.

b) (3 pts) Diferencie **compilação AOT**, **interpretação** e **compilação JIT**. Dê um exemplo de cada.

---

## Questão 2 (8 pts): Classificação de erros

```c
int main()
{
    int v[4], i, 3total;
    for (i = 0; i <= 4; i++
    {
        v[i] = i * 2;
        k = v[i] + 1;
    }
    return 0;
}
```

Aponte **um erro de cada tipo**: léxico, sintático, semântico (estático) e de execução (depois de corrigir os outros). Justifique cada um dizendo **qual fase** o detecta e por que as fases anteriores não conseguem.

---

## Questão 3 (8 pts): Memória

```c
int g = 10;

int f(int a) {
    static int s = 0;
    int l = a + g;
    s += l;
    return s;
}

int main() {
    int *p = malloc(sizeof(int));
    *p = f(1);
    *p += f(2);
    printf("%d", *p);
    free(p);
}
```

a) (4 pts) Para `g`, `a`, `s`, `l`, `p` e `*p`, diga a **área de memória** (estática, pilha ou heap) e o **escopo** (global ou local).
b) (2 pts) Qual é a saída? Mostre o valor de `s` a cada chamada.
c) (2 pts) `s` tem escopo local e vida estática. Explique a diferença entre escopo e tempo de vida.

---

## Questão 4 (6 pts): Escopo léxico × dinâmico

```c
int x = 5;
int f() { return x; }
int g() { int x = 20; return f() + x; }
// main chama g()
```

a) (3 pts) Qual o valor retornado por `g()` com escopo **léxico**? E com escopo **dinâmico**? Explique.
b) (3 pts) A linguagem C usa qual dos dois? Cite uma linguagem/versão com escopo dinâmico.

---

## Questão 5 (6 pts): Passagem de parâmetros em Java

```java
static void m(int a, int[] v, StringBuilder sb) {
    a = a + 1;
    v[0] = 99;
    v = new int[]{7};
    sb.append("x");
    sb = new StringBuilder("novo");
}
// main:
int a = 1;
int[] v = {0};
StringBuilder sb = new StringBuilder("s");
m(a, v, sb);
System.out.println(a + " " + v[0] + " " + sb);
```

a) (3 pts) Qual a saída? Explique linha a linha o que afeta a variável do chamador.
b) (3 pts) Java usa passagem por valor ou por referência? Justifique.

---

## Questão 6 (6 pts): Vínculo estático × dinâmico

```java
class A { void f() { System.out.println("A.f"); }
          static void g() { System.out.println("A.g"); } }
class B extends A { void f() { System.out.println("B.f"); }
                    static void g() { System.out.println("B.g"); } }

A x = new B();
x.f();
x.g();
```

a) (3 pts) O que imprime cada chamada?
b) (3 pts) Qual das duas chamadas usa vínculo **dinâmico**? O que decide o método chamado em cada caso?

---

## Questão 7 (8 pts): Assembly da JVM (Jasmin)

Dentro de `public static void main(String[] args)`, as variáveis estão nas posições:
`args`=0, `a`=1, `b`=2, `c`=3, `r`=4 (já declaradas e inicializadas). Escreva em **Jasmin** o código de:

```java
r = (a + b) * 2 - c;
```

Indique também o `.limit stack` mínimo necessário e `.limit locals`. Mostre a profundidade da pilha de operandos a cada instrução.

---

## Questão 8 (10 pts): Análise léxica

Um número é: um ou mais dígitos, opcionalmente seguidos de `.` e um ou mais dígitos. Identificador: letra ou `_`, seguido de letras, dígitos ou `_`.

a) (3 pts) Escreva as **expressões regulares** para os dois tokens.
b) (4 pts) Desenhe o **AFD** que reconhece número (com estados finais indicados).
c) (3 pts) O AFD aceita `12.50`? `3.`? `.5`? Justifique pelo AFD.

---

## Questão 9 (8 pts): Gramática ambígua

```
E → E + E | E * E | id
```

a) (3 pts) Mostre que é **ambígua** com duas árvores de derivação para `id + id * id`.
b) (3 pts) Reescreva sem ambiguidade, com `*` de **maior precedência** que `+` e ambos associativos à esquerda.
c) (2 pts) Qual das árvores do item (a) o item (b) preserva?

---

## Questão 10 (14 pts): SLR(1)

```
0: S' → S
1: S  → a S b
2: S  → c
```

a) (4 pts) Construa os conjuntos de itens LR(0) (I0 ... I5).
b) (2 pts) Calcule `FOLLOW(S)`.
c) (5 pts) Monte a tabela SLR(1) (ações e desvios).
d) (3 pts) Simule o parser para a entrada `a c b $`, mostrando a pilha a cada passo.

---

## Questão 11 (14 pts): LL(1)

```
C → if B then C else C
  | if B then C
  | x
B → b
```

a) (3 pts) A gramática pode ser usada diretamente em LL(1)? Por quê?
b) (3 pts) Aplique a **fatoração à esquerda**.
c) (4 pts) Calcule FIRST e FOLLOW de cada não terminal da nova gramática.
d) (4 pts) Monte a tabela LL(1). A gramática é LL(1)? Se houver conflito, explique a causa.

---

## Questão 12 (6 pts): Família LR

a) (3 pts) Explique como **LR(0)**, **SLR(1)** e **LALR(1)** decidem uma **redução** (que informação usam).
b) (3 pts) Ordene por poder de reconhecimento LR(0), SLR(1), LALR(1) e LR(1) canônico e diga o que o LALR faz com os estados do LR(1) para reduzir o tamanho da tabela.
