# Compiladores — Revisão 1: respostas completas

# Questão 1 — Erros no programa em C

```c
void main()
{
    float v[5], i;

    i = 1A;
    while (i <= 5
    {
        v[i] = i*10;
        i++;
    }
}
```

## Erro léxico — `i = 1A;`
O *scanner* tenta formar tokens por casamento de padrões (expressões regulares). `1A` começa como número, mas termina com uma letra:
não é um número válido (`1`, `1.0`, `0x1A`...) e não é um identificador (identificadores não começam com dígito).
Nenhum padrão de token reconhece essa sequência → **erro léxico**.

## Erro sintático — `while (i <= 5`
Falta o `)` que fecha a condição do `while`. A gramática exige `while ( expressão ) comando`.
O *parser* recebe `{` quando esperava `)` → a sequência de tokens não pertence à linguagem → **erro sintático**.

## Erro semântico (só na análise semântica) — `v[i]`
`i` foi declarada como `float`, e o índice de um vetor precisa ser de tipo **inteiro**.
A gramática aceita `v[expressão]`, então o parser não reclama; só o analisador semântico, consultando a tabela de símbolos
(tipo de `i`), detecta o erro de tipo (gcc: *array subscript is not an integer*).

## Comportamento indefinido (mesmo após corrigir tudo)
Correção: `i = 1;`, `while (i <= 5)` e `v[(int)i] = i*10;` (ou declarar `int i`).

- O vetor `float v[5]` tem índices válidos **0 a 4**.
- A condição `i <= 5` deixa o laço executar com `i = 5` → `v[5] = 50` escreve **fora dos limites** (*buffer overflow*).
- C não verifica limites → **comportamento indefinido** (pode corromper outra variável, travar ou "funcionar").
- Correção real: `while (i < 5)` (e iniciar `i` em 0 se quiser preencher `v[0]`).

> Observação: `void main()` não é padrão ISO (o correto é `int main`), mas compiladores costumam aceitar com *warning*.


---

# Questão 2 — Erros em Java

**a) Léxico (scanner)** — caractere/sequência que não forma nenhum token:
```java
int x = 3 # 4;          // '#' não pertence ao alfabeto da linguagem
String s = "abc;        // string literal não terminada
```

**b) Sintático (parser)** — tokens válidos, mas em ordem que a gramática não permite:
```java
if (x > 0 {             // falta ')'
    x = 1;
}
int y = ;               // falta a expressão
```

**c) Semântico estático (analisador semântico, em tempo de compilação)** — programa bem formado sintaticamente, mas que viola regras de significado (tipos, declarações):
```java
int x = "hello";        // tipos incompatíveis: String → int
y = 10;                 // variável não declarada
int z; System.out.println(z);   // variável possivelmente não inicializada
```

**d) Semântico dinâmico (durante a execução)** — só se descobre ao rodar, depende dos valores:
```java
int a = 5, b = 0;
System.out.println(a / b);        // ArithmeticException: divisão por zero

int[] v = new int[3];
v[3] = 1;                         // ArrayIndexOutOfBoundsException

String s = null;
s.length();                       // NullPointerException

Object o = "texto";
Integer i = (Integer) o;          // ClassCastException
```


---

# Questão 3 — Escopo léxico

**Escopo léxico (ou estático):** o vínculo de um nome à sua declaração é determinado pela **estrutura textual do programa**,
em tempo de compilação. Um identificador refere-se à declaração mais próxima que o envolve no texto
(bloco atual → bloco externo → ... → global), **independentemente de quem chamou a função**.

**Linguagens com escopo léxico:** C, Java (também Pascal, Python, JavaScript, Scheme).

**Linguagem/versão com escopo dinâmico:** LISP original (LISP 1.5) e o Emacs Lisp (antes do Emacs 24, quando o *lexical-binding* passou a existir como opção).
Outros exemplos: Bash e Perl 4 (variáveis `local`).

**Exemplo da diferença:**
```c
int x = 1;
void f() { printf("%d", x); }
void g() { int x = 2; f(); }
// g();
```
- Escopo léxico: `f` enxerga o `x` global → imprime **1**.
- Escopo dinâmico: `f` usa o `x` mais recente na cadeia de chamadas (o de `g`) → imprime **2**.


---

# Questão 4 — Áreas de memória (exemplos em C)

| Área | Alocação | Liberação | Exemplo de variável |
|---|---|---|---|
| **Estática** (segmentos `.data`, `.bss`, `.rodata`) | Pelo compilador/*linker*, antes da execução (endereço fixo); tempo de vida = programa inteiro | Automática, ao término do programa | variável global `int contador;`, variável `static int n;` dentro de função, literais de string |
| **Pilha** (*stack*) | Automática, a cada chamada de função (registro de ativação: parâmetros, locais, endereço de retorno), movendo o ponteiro de pilha | Automática, no retorno da função (desempilha) — LIFO | variável local `int i;` e parâmetros de função |
| **Heap** | Explícita pelo programador, em tempo de execução: `malloc`, `calloc`, `realloc` | Explícita pelo programador: `free` (esquecer → *memory leak*; usar após free → comportamento indefinido) | o vetor apontado por `int *p = malloc(10 * sizeof(int));` (o ponteiro `p` fica na pilha, os 10 inteiros no heap) |

Há também a área de **código** (*text*), que guarda as instruções do programa (somente leitura), e os **registradores**, para valores temporários.

```c
int g = 10;                    // estática
void f(int a) {                // 'a' na pilha
    static int s = 0;          // estática (escopo local, vida global)
    int local = 1;             // pilha
    int *p = malloc(4 * sizeof(int));   // p na pilha, bloco no heap
    free(p);
}
```


---

# Questão 5 — Escopo local × global em C

**Escopo local (de bloco/função):** variáveis declaradas **dentro de uma função ou bloco `{ }`**, incluindo os **parâmetros formais**.
São visíveis só do ponto de declaração até o fim do bloco. Inclui variáveis `static` declaradas dentro de função
(escopo local, mas tempo de vida estático).

**Escopo global (de arquivo):** variáveis declaradas **fora de qualquer função**. São visíveis do ponto de declaração até o fim do arquivo
(e em outros arquivos via `extern`). Se declaradas com `static` no nível do arquivo, ficam restritas àquele arquivo (ligação interna).

```c
int g;                 // global
static int h;          // global, visível só neste arquivo

void f(int p)          // p: local
{
    int a;             // local
    {
        int b;         // local ao bloco interno
    }
}
```
> Escopo (onde o nome é visível) não é o mesmo que tempo de vida (quando o objeto existe).


---

# Questão 6 — Quando o código é traduzido?

- **Interpretação:** a tradução/execução acontece **durante a execução**, comando por comando (ou bytecode por bytecode). O interpretador lê o código-fonte (ou bytecode) e executa cada instrução na hora, **sem gerar executável**. Ex.: Python (CPython), shell.
- **Compilador tradicional (AOT, *ahead-of-time*):** o programa inteiro é traduzido para código de máquina **antes da execução** (em tempo de compilação), gerando um executável que depois roda direto no hardware. Ex.: C com gcc.
- **Compilador JIT (*just-in-time*):** a tradução para **código de máquina nativo** ocorre **durante a execução**, normalmente a partir de bytecode, e geralmente só nos trechos mais usados (*hot spots*); o código nativo gerado fica em cache. Ex.: JVM (HotSpot), V8 (JavaScript).

Em Java: `javac` compila (antes) para bytecode; na execução, a JVM interpreta o bytecode e o JIT compila os métodos quentes para código nativo.


---

# Questão 7 — Características de Python determinadas só em tempo de execução

1. **Tipagem dinâmica:** o tipo pertence ao valor, não à variável; é verificado na execução.
```python
x = 10
x = "texto"      # válido: x muda de tipo
def soma(a, b): return a + b
soma(1, 2)       # 3
soma("a", "b")   # "ab" — o significado de + só é decidido com os tipos reais
soma(1, "a")     # TypeError, só aparece quando executa
```
2. **Vínculo dinâmico de métodos/atributos (e criação dinâmica de membros):** o método chamado e a existência de atributos são resolvidos na execução (*duck typing*).
```python
class A: pass
a = A()
a.nome = "Ana"          # atributo criado em tempo de execução
def fala(obj): obj.falar()   # funciona para qualquer objeto que tenha falar()
```
Outras: `eval`/`exec`, `import` dinâmico, erros de nome (`NameError`) e de índice (`IndexError`) só ocorrem ao executar.


---

# Questão 8 — Verificação estática × dinâmica de tipos

**Estática:** os tipos são verificados em **tempo de compilação**, a partir das declarações. Programas com erro de tipo nem chegam a executar.
Linguagens: C, C++, Java, Rust, Go, Haskell, Pascal.

**Dinâmica:** os tipos são verificados em **tempo de execução**, quando a operação é realizada, usando o tipo dos valores.
Linguagens: Python, JavaScript, Ruby, PHP, Lisp, Smalltalk.

| | Estática | Dinâmica |
|---|---|---|
| **Vantagens** | Erros detectados cedo; código mais rápido (sem checagens em execução, melhor otimização); documentação via tipos; melhor suporte de IDEs/refatoração | Mais flexível e concisa; prototipação rápida; facilita código genérico/*duck typing*; metaprogramação |
| **Desvantagens** | Mais verbosa/rígida; pode rejeitar programas que seriam corretos; exige anotações (mitigado por inferência de tipos) | Erros de tipo só aparecem na execução (talvez em produção); custo de checagem em tempo de execução; ferramentas têm menos informação |

Observações: a maioria das linguagens mistura as duas (Java faz checagens dinâmicas em *casts* e arrays); existe tipagem gradual (TypeScript, Python com *type hints* + mypy).


---

# Questão 9 — Passagem por valor × por referência

- **Por valor:** o parâmetro formal recebe uma **cópia** do valor do argumento. Alterar o parâmetro **não afeta** a variável do chamador.
- **Por referência:** o parâmetro formal é um **alias** (o endereço) da variável do chamador. Alterar o parâmetro **altera** a variável original. Ex.: `int &x` em C++, `var` em Pascal.

## Em Java: **sempre por valor**
**Tipos primitivos:** copia-se o valor.
```java
static void inc(int x) { x = x + 1; }
int a = 5; inc(a);          // a continua 5
```
**Objetos:** o que se copia é o **valor da referência** (o "endereço"). Logo:
- é possível **modificar o objeto** apontado (a mudança é vista pelo chamador);
- **reatribuir** o parâmetro não afeta a variável do chamador.
```java
static void muda(int[] v) { v[0] = 99; }           // altera o objeto: o chamador vê
static void troca(int[] v) { v = new int[]{7}; }   // só muda a cópia da referência

int[] arr = {1, 2};
muda(arr);    // arr[0] == 99
troca(arr);   // arr continua {99, 2}
```
Por isso um `swap(a, b)` escrito em Java com parâmetros inteiros **não funciona**, ao contrário de C++ com referências.


---

# Questão 10 — Subtipagem em Java

1. **Herança de classes** (`extends`): a subclasse é subtipo da superclasse (herda implementação e interface). Herança simples.
```java
class Animal {}
class Cachorro extends Animal {}
Animal a = new Cachorro();   // subtipagem
```
2. **Implementação de interfaces** (`implements`): a classe é subtipo da interface (herda só o contrato). Pode implementar várias; interfaces também podem estender outras interfaces (`extends`).
```java
interface Voador { void voar(); }
class Passaro implements Voador { public void voar() {} }
Voador v = new Passaro();
```


---

# Questão 11 — Tabela de símbolos

## Informações armazenadas
| Informação | Exemplo |
|---|---|
| Nome (lexema) | `contador`, `soma` |
| Categoria | variável, constante, função, parâmetro, tipo, rótulo |
| Tipo | `int`, `float[5]`, `int → int` |
| Escopo / nível de aninhamento | global, local à função `f`, bloco interno |
| Endereço/deslocamento e tamanho | variável local a 8 bytes do início do registro de ativação |
| Para funções: nº e tipos dos parâmetros, tipo de retorno | `int soma(int, int)` |
| Linha da declaração, se foi inicializada/usada | para mensagens de erro e avisos |

## Em que fase são necessárias
- **Análise léxica:** o *scanner* pode inserir/consultar identificadores (distinguir palavras reservadas de identificadores).
- **Análise sintática:** pode inserir as declarações conforme são reconhecidas.
- **Análise semântica (principal usuária):** precisa do **tipo, escopo e categoria** para verificar declaração antes do uso, compatibilidade de tipos, número/tipo de argumentos em chamadas. Justificativa: o significado de um nome só é conhecido pela sua declaração, que está registrada na tabela.
- **Geração de código (intermediário/final):** precisa de **endereço, tamanho e deslocamento** para gerar acessos à memória; as informações vêm da tabela.
- Otimização e depuração também a consultam.


---

# Questão 12 — Montador

Um **montador** (*assembler*) é o programa que traduz código em **linguagem assembly** (mnemônicos como `iload_1`, `mov`, `add`) para **código de máquina/objeto** (binário).
Ele troca mnemônicos por *opcodes*, resolve rótulos e símbolos para endereços (normalmente em duas passagens) e gera um arquivo objeto, depois ligado pelo *linker*.
É a tradução mais simples (quase 1 para 1), diferente de um compilador (linguagem de alto nível → baixo nível).
Exemplo para a JVM: o **Jasmin** monta assembly da JVM em arquivos `.class`.


---

# Questão 13 — Assembly da JVM (sintaxe Jasmin)

Suposição: o bloco está dentro de `public static void main(String[] args)`, então o slot 0 guarda `args`, `a`=1, `b`=2, `c`=3.

```
.class public Main
.super java/lang/Object

.method public static main([Ljava/lang/String;)V
    .limit stack 3
    .limit locals 4

    ; a = 2
    iconst_2
    istore_1
    ; c = 5
    iconst_5
    istore_3
    ; b = 0
    iconst_0
    istore_2

    ; if (a > 0 && a < c + 30)
    iload_1
    ifle FIM_IF            ; se a <= 0, pula (curto-circuito do &&)
    iload_1
    iload_3
    bipush 30
    iadd                   ; c + 30
    if_icmpge FIM_IF       ; se a >= c + 30, pula

    ; b = (a + 10) * 2 + c
    iload_1
    bipush 10
    iadd
    iconst_2
    imul
    iload_3
    iadd
    istore_2

FIM_IF:
    ; System.out.println(b)
    getstatic java/lang/System/out Ljava/io/PrintStream;
    iload_2
    invokevirtual java/io/PrintStream/println(I)V
    return
.end method
```

**Pontos-chave:**
- A condição é **invertida** nos desvios: pula para fora do `if` quando a condição é **falsa**.
- `&&` usa **curto-circuito**: se `a > 0` falha, a segunda parte nem é avaliada.
- Expressões são avaliadas na **pilha** (notação pós-fixa): `(a+10)*2+c` → `a 10 + 2 * c +`.
- Pilha máxima = 3 (`a`, `c`, `30`).
- Execução: a=2, c=5 → `2>0` e `2<35` → `b = 12*2+5 = 29`. Saída: **29**.


---

# Questão 14 — Vínculo estático × dinâmico de métodos

**Vínculo estático (*static binding*)**
- *Quando:* em **tempo de compilação**.
- *Como:* o compilador usa o **tipo declarado (estático)** da referência (e, em sobrecarga, os tipos dos argumentos) para escolher o método.
- *Onde ocorre:* métodos `static`, `private`, `final`, construtores e **sobrecarga** (*overload*); em C++, métodos não `virtual`.

**Vínculo dinâmico (*dynamic binding*)**
- *Quando:* em **tempo de execução**.
- *Como:* usa-se a **classe real do objeto**. Cada classe tem uma tabela de métodos virtuais (*vtable*); o objeto aponta para a da sua classe, e a chamada indexa a tabela e salta para o endereço do método (`invokevirtual`/`invokeinterface` na JVM).
- *Onde ocorre:* métodos de instância sobrescritos (*override*) em Java (padrão), `virtual` em C++. É a base do polimorfismo.

```java
class Animal { void som() { System.out.println("..."); } }
class Cao extends Animal { void som() { System.out.println("Au"); } }

Animal a = new Cao();
a.som();   // dinâmico: imprime "Au" (classe real é Cao)
```
Se `som` fosse `static`, `private` ou `final`, a chamada seria resolvida pelo tipo declarado `Animal` (estático).


---

# Questão 15 — Árvore sintática abstrata (AST)

É uma representação em árvore da **estrutura sintática essencial** do programa, descartando detalhes da gramática concreta
(parênteses, pontuação, não terminais intermediários). Os **nós internos** são operadores/construções (`+`, `if`, `while`, atribuição) e as **folhas** são operandos (identificadores, constantes).

Difere da árvore de derivação (*parse tree*), que contém todos os símbolos da gramática. Exemplo para `a + b * c`:
```
    +
   / \
  a   *
     / \
    b   c
```
A AST é usada na análise semântica (verificação de tipos) e na geração de código, e a precedência fica implícita na forma da árvore.


---

# Questão 16 — Gramática pós-fixada e árvore de derivação

## Gramática
```
E → E E +
  | E E -
  | E E *
  | E E /
  | c
```
(Em BNF, com `op` separado: `E → E E op | c` e `op → + | - | * | /`.) Não precisa de parênteses nem de precedência.

## Expressão: `c c + c * c c - /`
Lendo com uma pilha: `(c+c)`, depois `(c+c)*c`, depois `(c-c)` e por fim `/`.
Infixa equivalente: `((c + c) * c) / (c - c)`.

## Árvore sintática (derivação)
```
E
├── E
│   ├── E
│   │   ├── E ── c
│   │   ├── E ── c
│   │   └── +
│   ├── E ── c
│   └── *
├── E
│   ├── E ── c
│   ├── E ── c
│   └── -
└── /
```
Derivação (mais à direita, resumida):
`E ⇒ E E / ⇒ E (E E -) / ⇒ ... ⇒ ((E E +) E *) (c c -) / ⇒ ... c c + c * c c - /`

## AST correspondente
```
          /
        /   \
      *       -
     / \     / \
    +   c   c   c
   / \
  c   c
```


---

# Questão 17 — Pós-fixa → infixa

`15 5 + 10 * 50 40 - /`

Processamento com pilha:
| Token | Pilha (expressões) |
|---|---|
| 15 | 15 |
| 5 | 15, 5 |
| + | (15 + 5) |
| 10 | (15 + 5), 10 |
| * | ((15 + 5) * 10) |
| 50 | ..., 50 |
| 40 | ..., 50, 40 |
| - | ((15 + 5) * 10), (50 - 40) |
| / | (((15 + 5) * 10) / (50 - 40)) |

**Resposta (infixa):** `((15 + 5) * 10) / (50 - 40)` — com parênteses mínimos: `(15 + 5) * 10 / (50 - 40)`.

Valor: `20 * 10 / 10 = 20`.


---

# Questão 18 — BNF

**Backus-Naur Form** é uma **metalinguagem** (notação) para descrever a sintaxe de linguagens por meio de **gramáticas livres de contexto**.
Foi criada por Backus e Naur para a definição do ALGOL 60.

Elementos: símbolos **não terminais** (`<expr>`), **terminais** (tokens), o símbolo de definição `::=` e a alternativa `|`.
```
<expr>   ::= <expr> "+" <termo> | <termo>
<termo>  ::= <termo> "*" <fator> | <fator>
<fator>  ::= "(" <expr> ")" | id | num
```
A **EBNF** estende a BNF com `{ }` (repetição), `[ ]` (opcional) e `( )` (agrupamento). A BNF é a base dos geradores de analisadores sintáticos (yacc/bison etc.).


---

# Questão 19 — Tabela LR(0)

Gramática aumentada:
```
0: E' → E
1: E → E E +
2: E → E E -
3: E → E E *
4: E → E E /
5: E → c
```

## Autômato LR(0) (conjuntos de itens)
- **I0** = fecho de `E' → .E`: `E'→.E`, `E→.E E +`, `E→.E E -`, `E→.E E *`, `E→.E E /`, `E→.c`
- **I1** = goto(I0,E): `E'→E.`, `E→E.E +` (e `-`, `*`, `/`) + fecho (`E→.E E op`, `E→.c`)
- **I2** = goto(I0,c) = goto(I1,c) = goto(I3,c): `E→c.`
- **I3** = goto(I1,E): `E→E E.+` (e `-`,`*`,`/`), `E→E.E +` (e demais) + fecho
- goto(I3,E) = **I3** (laço)
- **I4** = goto(I3,+): `E→E E +.`
- **I5** = goto(I3,-): `E→E E -.`
- **I6** = goto(I3,*): `E→E E *.`
- **I7** = goto(I3,/): `E→E E /.`

## Tabela LR(0)
Em LR(0), estados com item completo reduzem em **todas** as colunas de terminais.

| Estado | c | + | - | * | / | $ | E |
|---|---|---|---|---|---|---|---|
| 0 | s2 | | | | | | 1 |
| 1 | s2 | | | | | acc | 3 |
| 2 | r5 | r5 | r5 | r5 | r5 | r5 | |
| 3 | s2 | s4 | s5 | s6 | s7 | | 3 |
| 4 | r1 | r1 | r1 | r1 | r1 | r1 | |
| 5 | r2 | r2 | r2 | r2 | r2 | r2 | |
| 6 | r3 | r3 | r3 | r3 | r3 | r3 | |
| 7 | r4 | r4 | r4 | r4 | r4 | r4 | |

Sem conflitos: a gramática é LR(0). Teste com `c c +`: pilha `0` →c→ `0 2` →r5→ `0 1` →c→ `0 1 2` →r5→ `0 1 3` →+→ `0 1 3 4` →r1→ `0 1` →$→ **aceita**.


---

# Questão 20 — LR(0) × SLR(1) × LALR(1)

Os três constroem uma tabela *shift/reduce* a partir de autômatos de itens LR. Diferem em **como decidem as reduções** (quanto lookahead usam e quão preciso é):

| Método | Autômato | Quando reduz `A → α.` |
|---|---|---|
| **LR(0)** | itens LR(0) | em **qualquer** símbolo de entrada (sem lookahead) → muitos conflitos |
| **SLR(1)** | os mesmos itens LR(0) | só se o próximo token ∈ **FOLLOW(A)** (lookahead global, impreciso) |
| **LALR(1)** | itens LR(1), com estados de mesmo núcleo **fundidos** | só se o token ∈ lookaheads **específicos daquele estado** (mais preciso que FOLLOW) |

- Poder: LR(0) ⊂ SLR(1) ⊂ LALR(1) ⊂ LR(1).
- LR(0), SLR(1) e LALR(1) têm o **mesmo número de estados** (tabelas pequenas); o LR(1) completo tem muito mais.
- A fusão no LALR pode criar conflitos reduce/reduce que o LR(1) não teria, mas não novos shift/reduce.
- yacc e bison usam LALR(1).


---

# Questão 21 — Tabela SLR(1)

Gramática aumentada:
```
0: P' → P
1: P → T id ( L )
2: T → int
3: T → float
4: L → L , T id
5: L → T id
```
**FOLLOW:** FOLLOW(P) = {$}; FOLLOW(T) = {id}; FOLLOW(L) = {`)`, `,`}.

## Estados (itens LR(0))
| Estado | Itens |
|---|---|
| 0 | `P'→.P`, `P→.T id ( L )`, `T→.int`, `T→.float` |
| 1 | `P'→P.` |
| 2 | `P→T . id ( L )` |
| 3 | `T→int.` |
| 4 | `T→float.` |
| 5 | `P→T id . ( L )` |
| 6 | `P→T id ( . L )`, `L→.L , T id`, `L→.T id`, `T→.int`, `T→.float` |
| 7 | `P→T id ( L . )`, `L→L . , T id` |
| 8 | `L→T . id` |
| 9 | `P→T id ( L ) .` |
| 10 | `L→L , . T id`, `T→.int`, `T→.float` |
| 11 | `L→T id .` |
| 12 | `L→L , T . id` |
| 13 | `L→L , T id .` |

## Tabela SLR(1)
| Estado | id | ( | ) | , | int | float | $ | P | T | L |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 | | | | | s3 | s4 | | 1 | 2 | |
| 1 | | | | | | | acc | | | |
| 2 | s5 | | | | | | | | | |
| 3 | r2 | | | | | | | | | |
| 4 | r3 | | | | | | | | | |
| 5 | | s6 | | | | | | | | |
| 6 | | | | | s3 | s4 | | | 8 | 7 |
| 7 | | | s9 | s10 | | | | | | |
| 8 | s11 | | | | | | | | | |
| 9 | | | | | | | r1 | | | |
| 10 | | | | | s3 | s4 | | | 12 | |
| 11 | | | r5 | r5 | | | | | | |
| 12 | s13 | | | | | | | | | |
| 13 | | | r4 | r4 | | | | | | |

Sem conflitos → a gramática é SLR(1). As reduções só aparecem nas colunas de FOLLOW (por isso `r2`/`r3` só em `id`, `r5`/`r4` em `)` e `,`, `r1` em `$`).


---

# Questão 22 — Tabela LL(1)

A gramática tem **recursão à esquerda** (`L → L , T id`), incompatível com LL(1). Eliminando:
```
P  → T id ( L )
T  → int | float
L  → T id L'
L' → , T id L' | ε
```

**FIRST:** FIRST(P) = FIRST(T) = FIRST(L) = {int, float}; FIRST(L') = {`,`, ε}
**FOLLOW:** FOLLOW(P) = {$}; FOLLOW(T) = {id}; FOLLOW(L) = FOLLOW(L') = {`)`}

## Tabela LL(1)
| | int | float | id | ( | ) | , | $ |
|---|---|---|---|---|---|---|---|
| **P** | P → T id ( L ) | P → T id ( L ) | | | | | |
| **T** | T → int | T → float | | | | | |
| **L** | L → T id L' | L → T id L' | | | | | |
| **L'** | | | | | L' → ε | L' → , T id L' | |

Cada célula tem no máximo uma produção → gramática LL(1). `L' → ε` entra na coluna `)` por causa de FOLLOW(L').


---

# Questão 23 — LL(1) × LALR(1)

## Vantagens do LL(1)
- Simples de entender e de implementar (principalmente como **descendente recursivo**, à mão).
- Boa **recuperação e mensagens de erro** (sabe-se o que era esperado).
- Fácil integrar ações semânticas e atributos herdados; tabelas pequenas.

## Desvantagens do LL(1)
- **Menos poderoso**: a classe de gramáticas LL(1) é menor que LALR(1).
- Exige gramática **sem recursão à esquerda** e **fatorada**, o que a torna menos natural e complica associatividade à esquerda e a AST.
- Decide com apenas 1 token de lookahead, **antes** de ver o resto da construção.

(O LALR(1) tem as vantagens e desvantagens inversas: reconhece gramáticas mais naturais, com recursão à esquerda, mas as tabelas são difíceis de fazer à mão e os conflitos são mais difíceis de depurar.)

## Geradores
- **Top-down:** ANTLR, JavaCC (também Coco/R).
- **Bottom-up:** Yacc/Bison, CUP (Java CUP), SableCC.


---

# Questão 24 — Tradução dirigida pela sintaxe

Cada `imprimir` é executado quando a produção é **reduzida** (análise LR, ação ao final da produção). Entrada: `a + b * ( c + a ) + b`.

| Passo | Redução | Saída acumulada |
|---|---|---|
| 1 | `F → a` | a |
| 2 | `F → b` | a b |
| 3 | `F → c` | a b c |
| 4 | `F → a` | a b c a |
| 5 | `E → E + T` (dentro dos parênteses) | a b c a + |
| 6 | `T → T * F` (após `F → (E)`) | a b c a + * |
| 7 | `E → E + T` (a + (b*(c+a))) | a b c a + * + |
| 8 | `F → b` | a b c a + * + b |
| 9 | `E → E + T` | a b c a + * + b + |

**Tradução:** `a b c a + * + b +`

É a **notação pós-fixa** da expressão. Respeita a precedência (`*` antes de `+`), os parênteses e a associatividade à esquerda: `((a + (b * (c + a))) + b)`.

