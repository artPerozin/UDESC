# Guia de estudo — Compiladores (Revisão 1)

Este guia explica **como pensar** para resolver cada grupo de questões. As respostas completas estão em `revisao/qNN.md`.

---

## 0. O mapa geral: as fases de um compilador

```
código-fonte → [Léxica] → tokens → [Sintática] → árvore → [Semântica] → árvore anotada
             → [Código intermediário] → [Otimização] → [Geração de código] → executável
                          (tabela de símbolos consultada por quase todas)
```

| Fase | Pergunta que responde | Exemplo de erro |
|---|---|---|
| Léxica (scanner) | "Isto forma um token válido?" | `1A`, `#`, string sem fechar |
| Sintática (parser) | "Os tokens estão na ordem certa?" | falta `)` |
| Semântica | "Isto faz sentido (tipos, declarações)?" | `int x = "a";` |
| Execução | "O valor causa problema agora?" | divisão por zero, índice fora do vetor |

**Truque para classificar erros:** pergunte primeiro "um token isolado já está errado?" (léxico). Se não, "a sequência de tokens viola a gramática?" (sintático). Se não, "os tipos/declarações fazem sentido?" (semântico estático). Se tudo passou, só dá para saber rodando (dinâmico).

➡ Questões 1, 2, 11, 12, 15.

---

## 1. Questão 1 — como caçar erros em um código

1. Leia **linha por linha** como se fosse o scanner: cada pedaço é um token válido? `1A` não é.
2. Depois como o parser: `while (` precisa de `)`. Falta → sintático.
3. Depois como o semântico: pergunte "qual o tipo de cada coisa?". `i` é `float` usado como índice → erro de tipo.
4. Comportamento indefinido: **após consertar tudo**, simule o laço. Vetor de 5 posições vai de 0 a 4; `i <= 5` chega a 5 → fora do limite.

Lição: o compilador C **não** checa limites de vetor; por isso é comportamento indefinido, não erro.

---

## 2. Escopo, memória e vínculo (Q3, Q4, Q5, Q14)

**Escopo ≠ tempo de vida.**
- Escopo: *onde o nome é visível* (decidido pelo texto → léxico).
- Tempo de vida: *quando o objeto existe na memória*.
- Exemplo que mostra a diferença: `static int n;` dentro de função → escopo **local**, vida **estática**.

**Memória, o jeito de decorar:** pergunte "quem aloca e quem libera?"
- Estática → o compilador aloca, some só no fim do programa.
- Pilha → a chamada da função aloca, o retorno libera (automático).
- Heap → **você** aloca (`malloc`) e **você** libera (`free`).

**Vínculo estático × dinâmico:** pergunte "o que decide qual método chamar: o tipo **declarado** ou o objeto **real**?"
- Tipo declarado, decidido na compilação → estático (`static`, `private`, `final`, sobrecarga).
- Objeto real, decidido na execução → dinâmico (métodos sobrescritos, via *vtable*).

---

## 3. Tipos e parâmetros (Q7, Q8, Q9, Q10)

- **Estática × dinâmica:** estática verifica **antes** de rodar (C, Java); dinâmica **durante** (Python, JavaScript).
- **Java é sempre passagem por valor.** O que confunde: com objetos, o *valor* copiado é a **referência**. Teste mental:
  - "Estou mexendo **dentro** do objeto?" → o chamador vê.
  - "Estou **trocando** o parâmetro para apontar para outro objeto?" → o chamador não vê.
- **Subtipagem em Java:** `extends` (classes) e `implements` (interfaces).

---

## 4. Como o código roda (Q6, Q13)

- Interpretador: traduz **enquanto executa**, sem executável.
- Compilador AOT: traduz **tudo antes**.
- JIT: traduz **durante a execução**, mas para código nativo, e só o que é muito usado.

### Q13 — como traduzir para assembly da JVM (receita)
1. **Numere as variáveis locais** (slots): `args`=0, `a`=1, `b`=2, `c`=3.
2. **Expressões** viram pós-fixa: empilhe operandos, depois aplique o operador. `(a+10)*2+c` → `iload a, bipush 10, iadd, iconst_2, imul, iload c, iadd`.
3. **`if`**: gere o teste **invertido** e pule para o fim se for falso (`ifle`, `if_icmpge`...).
4. **`&&`**: curto-circuito, um desvio por condição, ambos indo para o mesmo rótulo.
5. `println` exige: `getstatic System.out`, **depois** o argumento, depois `invokevirtual`.
6. Confira simulando a pilha com os valores (a=2, c=5 → 29).

---

## 5. Gramáticas e análise sintática (Q16–Q24)

### 5.1 Pós-fixa (Q16, Q17)
Use uma **pilha**: operando → empilha; operador → desempilha 2, combina, empilha o resultado (como expressão ou como valor). Na gramática `E → E E op | c`, a recursão cresce **à esquerda dos operadores**, como a pós-fixa.

### 5.2 Como construir a tabela LR(0) / SLR(1) (Q19, Q21)

**Passo a passo:**
1. **Aumente** a gramática: `S' → S`.
2. **Estado 0** = fecho de `S' → .S`. *Fecho*: se o ponto está antes de um não terminal, adicione todas as produções dele com o ponto no início.
3. Para cada símbolo X que aparece logo após um ponto, crie **goto(I, X)**: avance o ponto sobre X em todos os itens e faça o fecho. Se o conjunto já existe, reutilize o estado.
4. Preencha a tabela:
   - goto sobre **terminal** → `shift` (`sN`);
   - goto sobre **não terminal** → coluna de desvio (goto);
   - item `S' → S.` → `accept` em `$`;
   - item completo `A → α.` → `reduce` (regra k): em **LR(0)**, em todas as colunas; em **SLR(1)**, só nas colunas de **FOLLOW(A)**.
5. Se uma célula receber duas ações → **conflito** (a gramática não é daquela classe).

**Dica:** calcule **FOLLOW** antes de começar o SLR. Em `T id ( L )`, `T` sempre vem antes de `id` → FOLLOW(T)={id}. É isso que faz `T → int.` reduzir **só** em `id`.

### 5.3 Como construir a tabela LL(1) (Q22)
1. **Elimine recursão à esquerda:** `A → A α | β` vira `A → β A'`, `A' → α A' | ε`.
2. **Fatore** prefixos comuns.
3. Calcule **FIRST** e **FOLLOW**.
4. Para cada produção `A → α`: ponha-a nas colunas de **FIRST(α)**; se `α` pode derivar ε, ponha-a também nas colunas de **FOLLOW(A)**.
5. Uma produção por célula no máximo, senão não é LL(1).

### 5.4 Comparações (Q20, Q23)
- **Top-down (LL):** começa pelo símbolo inicial e **prevê** a produção.
- **Bottom-up (LR):** começa pelos tokens e **reduz** até o símbolo inicial (mais poderoso).
- LR(0) < SLR(1) < LALR(1) < LR(1) em poder, e a diferença está só em **quando permitir uma redução**.

### 5.5 Tradução dirigida pela sintaxe (Q24)
Em LR, a ação semântica roda **quando a produção é reduzida**. Se a ação é "imprimir o operador no fim da regra" e "imprimir o operando em `F → a`", a saída é a **notação pós-fixa**. Para conferir: converta a expressão para pós-fixa à mão e compare.

---

## 6. Autoteste rápido
1. Por que `1A` é erro léxico e não sintático?
2. Dê um exemplo de erro que o compilador Java não detecta, mas a JVM sim.
3. Em Java, por que `swap(int a, int b)` não funciona?
4. Qual a diferença entre `static int x` em uma função e uma variável local normal?
5. Em SLR, por que `T → int.` só reduz na coluna `id`?
6. Por que `L → L , T id` impede uma tabela LL(1)?
7. Converta `(a + b) * c` para pós-fixa.

*(Respostas: 1. nenhum padrão de token o reconhece. 2. divisão por zero / índice fora do vetor / null. 3. passagem por valor copia os inteiros. 4. mesmo escopo local, mas vida estática. 5. FOLLOW(T)={id}. 6. recursão à esquerda gera laço infinito no top-down. 7. `a b + c *`.)*
