# Guia de estudo — Compiladores (P2)

Cobre o que vem **depois do parsing** nos slides do professor: tradução dirigida pela sintaxe, AST/DAG, código de 3 endereços, expressões booleanas, análise semântica e ambiente em tempo de execução.
Parsing (LL/LR) e tabelas estão no `../P1/guia.md` (seção 5). Exercícios com respostas: `exercicios.md`.

> Fonte: `ConteudoCompiladores/Compiladores.pdf` (slides 87–105) e `AmbTempoExecucao.pdf`.
> Não sei exatamente o que cai na P2. Confirme com o professor e use a seção 8 para cruzar.

---

## 0. O fio condutor

O parser só diz "a frase é válida". Para *fazer algo* (calcular, checar tipos, gerar código) penduramos **regras semânticas** nas produções da gramática.

```
Parser (árvore de derivação)
   └── regras semânticas nas produções
         ├── calcular valor        → interpretador
         ├── montar árvore (AST)   → representação intermediária
         ├── checar tipos          → análise semântica
         └── emitir instruções     → código de 3 endereços
```

---

## 1. Definição Dirigida pela Sintaxe (slides 87–88)

É uma gramática livre de contexto em que **cada símbolo tem atributos** e **cada produção tem regras semânticas** (calcular, emitir código, atualizar tabela de símbolos, emitir erro).

| Tipo de atributo | De onde vem o valor | Fluxo na árvore |
|---|---|---|
| **Sintetizado** | dos **filhos** do nó | de baixo para cima ↑ |
| **Herdado** | do **pai e/ou irmãos** | de cima/lado para baixo ↓ |

Exemplo do slide (calculadora), para `1 + 2 * 3`:

```
S → E        { imprimir(E.val) }
E → E1 + T   { E.val = E1.val + T.val }
E → T        { E.val = T.val }
T → T1 * F   { T.val = T1.val * F.val }
T → F        { T.val = F.val }
F → ( E )    { F.val = E.val }
F → const    { F.val = const.lexval }
```

Árvore anotada: `F.val=1, F.val=2, F.val=3` → `T.val(2*3)=6` → `E.val(1+6)=7`.

**Truque de prova:** anote a árvore **de baixo para cima**: folhas primeiro, depois o pai, até a raiz.

---

## 2. S-atribuída × L-atribuída (slides 98–99)

- **S-atribuída:** só tem atributos **sintetizados**. Encaixa naturalmente em parsers **bottom-up (LR)**: ao reduzir uma produção, os filhos já foram calculados e estão na pilha. O exemplo da calculadora acima é S-atribuído.
- **L-atribuída:** pode ter herdados, mas cada atributo herdado de `Xj` em `A → X1 X2 ... Xn` só pode depender de:
  1. atributos dos símbolos **à esquerda** de Xj (X1 ... Xj-1);
  2. atributos **herdados** de A (o pai).

  Ou seja: a informação só flui **da esquerda para a direita**. Encaixa em parsers **top-down (LL / descendente recursivo)**.

**Como decidir:** olhe cada atributo *herdado* e pergunte "de quem ele depende?". Se depende de algo à **direita** dele, **não** é L-atribuída. Toda S-atribuída é L-atribuída (não há herdados para violar a regra).

---

## 3. Tradução top-down (slide 100)

A recursão à esquerda precisa sair para usar LL/descendente recursivo (`E → E + T` vira `E → T E'`). Mas aí a soma deixa de seguir a forma da árvore, e o valor parcial precisa ser **carregado** para a direita: é para isso que servem os atributos **herdados**.

Convenção do slide: `h` = herdado (valor acumulado até aqui), `s` = sintetizado (valor final devolvido).

```
E  → T {E'.h = T.val} E' {E.val = E'.s}
E' → + T {E'1.h = E'.h + T.val} E'1 {E'.s = E'1.s}
E' → ε {E'.s = E'.h}
T  → F {T'.h = F.val} T' {T.val = T'.s}
T' → * F {T'1.h = T'.h * F.val} T'1 {T'.s = T'1.s}
T' → ε {T'.s = T'.h}
F  → const {F.val = const.lexval}
F  → ( {push(T'.h); push(E'.h)} E {E'.h = pop(); T'.h = pop()}
```

Passo a passo para `2 + 3 * 4`:

1. `T → F T'`: `F.val = 2`, `T'.h = 2`; `T' → ε` ⇒ `T'.s = 2` ⇒ `T.val = 2`.
2. `E'.h = T.val = 2`. `E' → + T E'1`:
   - dentro de `T`: `F.val = 3`, `T'.h = 3`; `T' → * F T'1`: `T'1.h = 3 * 4 = 12`; `T'1 → ε` ⇒ `T'.s = 12` ⇒ `T.val = 12`.
   - `E'1.h = E'.h + T.val = 2 + 12 = 14`; `E'1 → ε` ⇒ `E'1.s = 14`.
3. `E'.s = 14` ⇒ `E.val = 14`.

Por que o `push/pop` em `F → ( E )`? Dentro dos parênteses, `E'.h` e `T'.h` são sobrescritos pela expressão interna; a pilha salva os valores do contexto externo e os restaura depois (os atributos aqui viram variáveis globais do parser).

---

## 4. AST e DAG (slides 89–91)

**AST (árvore sintática abstrata):** guarda só o que importa para o significado; some com parênteses redundantes e pontuação. Cada nó = uma construção da linguagem.

```
E → E1 + T   { E.ptr = criarNo('+', E1.ptr, T.ptr) }
E → T        { E.ptr = T.ptr }
T → T1 * F   { T.ptr = criarNo('*', T1.ptr, F.ptr) }
F → ( E )    { F.ptr = E.ptr }          ← parênteses somem
F → const    { F.ptr = criarFolha(const.lexval) }
```

`1 + 2 * 3` ⇒ raiz `+` com filhos `1` e `*(2, 3)`.

**Árvore de derivação × AST:** a de derivação tem todos os não terminais (E, T, F...) e tokens; a AST é enxuta. A AST do seu trabalho é o `Arvore.hs`.

**DAG:** AST em que **subexpressões iguais são compartilhadas** (um único nó, vários pais). Serve para evitar recalcular.
`a * b + c + a * b` = `((a*b) + c) + (a*b)`: o nó `a*b` aparece **uma vez** e é pai de dois lados:

```
        +
       / \
      +   \
     / \   \
    *   c   *   ← é o MESMO nó
   / \
  a   b
```

---

## 5. Código de 3 endereços (slides 92–97)

Forma geral: `x = y op z`, com no máximo 3 "endereços" (nomes, constantes ou **temporários** criados pelo compilador). É a AST "linearizada" e parece assembly.

Instruções do slide 94:

| Instrução | Significado |
|---|---|
| `x = y op z` | operação binária |
| `x = op y` | operação unária |
| `x = y` | cópia |
| `goto L` | desvio incondicional |
| `if x relop y goto L` | desvio condicional |
| `param x` / `call p` | passagem de parâmetro / chamada |
| `x = a[i]`, `a[i] = x` | acesso indexado |
| `*x = y`, `x = *y` | indireção |

### Gerando código com regras semânticas (slide 93)

Atributos: `.local` (onde está o resultado: nome ou temporário) e `.cod` (a lista de instruções). `++` concatena.

```
S → id = E   { S.cod = E.cod ++ gerar(id.lexval = E.local) }
E → E1 + T   { E.local = novoTemporario();
               E.cod = E1.cod ++ T.cod ++ gerar(E.local = E1.local + T.local) }
E → T        { E.local = T.local; E.cod = T.cod }
T → T1 * F   { T.local = novoTemporario();
               T.cod = T1.cod ++ F.cod ++ gerar(T.local = T1.local * F.local) }
F → ( E )    { F.local = E.local; F.cod = E.cod }
F → id       { F.local = id.lexval; F.cod = "" }
F → const    { F.local = const.lexval; F.cod = "" }
```

Exemplo do slide: `a = 2 * b + c`

```
t1 = 2 * b
t2 = t1 + c
a  = t2
```

**Dica:** cada `+` ou `*` gera **um** temporário novo e **uma** instrução. Cópias (`id`, `const`) não geram nada. A ordem segue a ordem de redução (operações mais internas/à esquerda primeiro).

### `while` traduzido (slides 96–97)

```
n = 1; f = 1;
while (n < 10) { f = f * n; n = n + 1; }
```

Versão 1 (dois desvios):

```
      n = 1
      f = 1
L1:   if n < 10 goto L2
      goto L3
L2:   f = f * n
      n = n + 1
      goto L1
L3:
```

Versão 2 (teste invertido, um desvio a menos, mais comum em compiladores reais):

```
      n = 1
      f = 1
L1:   if n >= 10 goto L3
      f = f * n
      n = n + 1
      goto L1
L3:
```

**Padrão:** laço = rótulo no teste → desvio de saída → corpo → `goto` de volta ao teste → rótulo de saída.

---

## 6. Expressões booleanas, curto-circuito e backpatching (slides 103–105)

### Ideia

Para `if`/`while`, a expressão booleana **não calcula um valor**: ela vira **desvios**. Cada condição gera duas instruções cujos destinos ainda não se conhecem:

```
if E1 rel E2 goto _     ← vai aqui se VERDADEIRA
goto _                  ← vai aqui se FALSA
```

Os destinos ficam em branco (`_`) e são preenchidos depois. Isso é o **backpatching** (remendo).

### Vocabulário

| Termo | Significado |
|---|---|
| `B.listav` | lista de instruções que desviam quando B é **verdadeira** (destino a preencher) |
| `B.listaf` | idem para **falsa** |
| `corrigir(lista, label)` | preenche o destino de todos os desvios da lista com `label` |
| `merge(l1, l2)` | junta duas listas |
| `M → ε` | marcador: guarda o rótulo da **próxima instrução** (`M.label`) |
| `N → ε` | marcador: emite um `goto _` e guarda a posição em `N.listav` |

### Regras (slide 103)

```
B → B1 or M C   { corrigir(B1.listaf, M.label);
                  B.listav = merge(B1.listav, C.listav);
                  B.listaf = C.listaf }
B → B1 and M C  { corrigir(B1.listav, M.label);
                  B.listaf = merge(B1.listaf, C.listaf);
                  B.listav = C.listav }
C → not C1      { C.listav = C1.listaf; C.listaf = C1.listav }
C → ( B )       { C.listav = B.listav; C.listaf = B.listaf }
C → E1 rel E2   { C.listav = criaLista(proxInst); C.listaf = criaLista(proxInst+1);
                  gerar(if E1.local rel E2.local goto _); gerar(goto _) }
```

**Como pensar:**
- **`or`:** se `B1` é *falsa*, ainda dá para ser verdadeira ⇒ falsa de B1 vai testar `C` (por isso `corrigir(B1.listaf, M.label)`). Se `B1` é verdadeira, já sabemos que o `or` é verdadeiro ⇒ vai direto para o destino de "verdadeiro" (fica na lista).
- **`and`:** se `B1` é *verdadeira*, ainda precisa testar `C`. Se `B1` é *falsa*, o `and` já é falso.

### Curto-circuito (slide 104)

Avaliar só até o resultado ser conhecido. Em `a < b or c < d`, se `a < b` for verdadeira, `c < d` **nem é executado**. O código gerado pelas regras acima já faz isso, porque desvia para fora sem passar pela segunda comparação. Importa quando a segunda parte tem efeito colateral ou pode dar erro (ex.: `p != 0 and x / p > 1`).

### Exemplo resolvido: `a < b or c < d` (instruções a partir de 100)

```
100: if a < b goto _     C1.listav = {100}
101: goto _              C1.listaf = {101}
     M.label = 102
102: if c < d goto _     C2.listav = {102}
103: goto _              C2.listaf = {103}
```

`or`: `corrigir({101}, 102)` ⇒ a 101 vira `goto 102`.
Resultado: **`B.listav = {100, 102}`**, **`B.listaf = {103}`**.

Código final:

```
100: if a < b goto _(V)
101: goto 102
102: if c < d goto _(V)
103: goto _(F)
```

### Comandos (slide 105)

```
S → if (B) then M S
      { corrigir(B.listav, M.label); corrigir(B.listaf, novoLabel()) }
```
Verdadeira ⇒ início do `S`. Falsa ⇒ **a instrução seguinte** ao `S`.

```
S → if (B) then M1 S1 N else M2 S2
      { corrigir(B.listav, M1.label); corrigir(B.listaf, M2.label);
        corrigir(N.listav, novoLabel()) }
```
`N` emite o `goto` que **pula o else** ao fim do `then`.

```
S → while M1 (B) M2 S
      { corrigir(B.listav, M2.label); gerar(goto M1.label);
        corrigir(B.listaf, novoLabel()) }
```
Verdadeira ⇒ corpo (`M2`). Fim do corpo ⇒ volta ao teste (`M1`). Falsa ⇒ depois do laço.

Exemplo: `while (a < b) x = x + 1;`

```
100: if a < b goto 102
101: goto 104
102: x = x + 1
103: goto 100
104:
```

---

## 7. Análise semântica / verificação de tipos (slides 101–102)

A sintaxe foi aprovada; agora checa o **contexto**: variável declarada? tipos compatíveis? A **tabela de símbolos** guarda nome → tipo (e escopo, etc.).

Declarações (slide 101):

```
D → var S
S → id L       { atribuirTipo(id.lexval, L.tipo) }
L → , id L1    { atribuirTipo(id.lexval, L.tipo); L.tipo = L1.tipo }
L → : T        { L.tipo = T.tipo }
T → integer    { T.tipo = integer }
T → string     { T.tipo = string }
```

Aqui o tipo é **propagado de trás para frente** (de `: T` até os ids), então os ids ficam com o tipo certo na tabela.

Expressões (slide 102):

```
E → E1 + T   { if (E1.tipo = T.tipo) then E.tipo = E1.tipo else error() }
F → id       { F.tipo = consultaTipo(id.lexval) }
F → constInt { F.tipo = Inteiro }
F → constReal{ F.tipo = Real }
```

**Observação do próprio slide:** numa situação real há **coerção de tipos** (ex.: `int + double` ⇒ converte o `int` e o resultado é `double`), geralmente numa passagem sobre a **AST**. É exatamente o que o seu `Semantico.hs` faz (insere `IntDouble`/`DoubleInt` e emite erros/advertências).

Exemplo com a mesma ideia do slide 5 (introdução): `final = (nota1 + nota2) / 2` com `final, nota1, nota2` `double`: o `2` é `int` ⇒ vira `intToDouble(2)` antes da divisão.

---

## 8. Ambiente em tempo de execução (`AmbTempoExecucao.pdf`)

### Organização da memória

```
Endereço 0   [ não usado ]
             [ Código ]
             [ Dados estáticos ]   globais, constantes, `static`
             [ Heap ↓ ]            malloc/free (alocação dinâmica)
             [ Pilha ↑ ]           registros de ativação
```

| Área | Quem aloca | Quando libera | Exemplo (C) |
|---|---|---|---|
| Estática | compilador | fim do programa | global, `static int x;` |
| Pilha | chamada da função | retorno da função | `int x;` local |
| Heap | programador | `free` (ou coletor de lixo) | `malloc` |

`static` dentro de função: escopo **local**, vida **estática**: o valor persiste entre chamadas. Em `foo` do slide, `x++` incrementa o mesmo `x` a cada chamada (`foo(3)` retorna 4, a próxima chamada retorna 5).

### Registro de ativação (activation record)

Bloco na pilha com o que uma chamada precisa: **parâmetros, endereço de retorno, variáveis locais** (e o `ebp` anterior, para restaurar o quadro do chamador).

### Chamada de função: `fat(3)` em 32 bits (slides 7–8 do `AmbTempoExecucao.pdf`)

Passos da chamada (convenção 32-bit, parâmetros **na pilha**):

1. Chamador faz `push 3` (parâmetro) e `call fat` ⇒ `call` empilha o **endereço de retorno**.
2. Callee: `push ebp; mov ebp, esp` ⇒ salva o `ebp` do chamador e cria o novo quadro.
3. Parâmetro acessado em **`[ebp+8]`** (acima: `ebp+4` é o retorno, `ebp+0` é o `ebp` salvo); locais em **`[ebp-4]`**, etc.
4. Retorno: `leave` (`mov esp, ebp; pop ebp`) + `ret`; chamador faz `add esp, 4` para tirar o parâmetro.

Pilha no ponto mais fundo (`fat(1)`), de baixo (endereços altos) para cima, como no slide:

```
1000  ebp-ant (main)      ← ebp de main = 1000;  x em ebp-4 = 996
 996  x
 992  n = 3               ← parâmetro de fat(3)
 988  ret
 984  ebp salvo (1000)    ← ebp de fat(3) = 984
 980  n = 2
 976  ret
 972  ebp salvo (984)     ← ebp de fat(2) = 972
 968  n = 1
 964  ret
 960  ebp salvo (972)     ← ebp de fat(1) = 960
```

Quadros ativos nesse instante: `main`, `fat(3)`, `fat(2)`, `fat(1)` (4 quadros). A pilha **cresce para endereços menores**.

### 32 bits × 64 bits (slides 7–9)

| | 32 bits (`ebp`) | 64 bits (`rbp`) |
|---|---|---|
| Parâmetros | na **pilha** (`[ebp+8]`) | em **registradores** (`edi`...); a função copia para o quadro (`[rbp-4]`) |
| Alinhamento | 4 bytes (flag usada no slide) | **16 bytes** (por isso `sub rsp, 16`) |

### Coleta de lixo (slides 10–12)

Libera automaticamente objetos **inacessíveis** no heap (McCarthy, 1959, para LISP). Evita: ponteiros pendentes, dupla liberação, vazamento de memória.

| | Reference Counting | Mark and Sweep |
|---|---|---|
| Ideia | contador de referências junto ao objeto; chega a 0 ⇒ libera na hora | **marca** o que é alcançável a partir das raízes e **varre** liberando o resto |
| Vantagem | simples; libera imediatamente | lida com **ciclos** |
| Problema | **overhead** a cada atribuição; **não libera referências circulares** | **suspende** o programa durante a coleta |

---

## 9. Mapa para o trabalho / prova prática

| Conceito | Onde está no seu trabalho (`Trabalho/`) |
|---|---|
| Léxico (tokens, linha:coluna) | `Lexico.x` (Alex) |
| Gramática + ações (monta AST) | `Sintatico.y` (Happy), regras semânticas = trechos `{ ... }` |
| AST | `Arvore.hs` |
| Análise semântica, coerção, tabela de símbolos | `Semantico.hs`, mônada `Result.hs` |
| Programa principal | `Main.hs` |

Se a prova prática pedir ajustes no compilador, treine mudar **uma coisa por camada**: um token novo (léxico), uma produção nova (sintático), uma regra de tipos nova (semântico). Veja os testes em `Trabalho/testes/`.

---

## 10. Checklist antes da prova

- [ ] Anotar uma árvore com atributos sintetizados (calculadora).
- [ ] Dizer se uma regra é S-atribuída, L-atribuída ou nenhuma (e justificar).
- [ ] Refazer a tradução top-down `E → T E'` com `h` e `s` para uma expressão.
- [ ] Desenhar AST e DAG de uma expressão.
- [ ] Gerar código de 3 endereços para expressão, `if`, `if-else` e `while`.
- [ ] Calcular `listav`/`listaf` com `and`/`or` e aplicar `corrigir`.
- [ ] Explicar curto-circuito e quando faz diferença.
- [ ] Verificar tipos de uma expressão e apontar onde entra a coerção.
- [ ] Desenhar a pilha de uma função recursiva (`fat`).
- [ ] Comparar Reference Counting × Mark and Sweep.
- [ ] Rever Assembly/Jasmin (Q12–Q13 da `../P1/revisao/`), que também está no plano.
