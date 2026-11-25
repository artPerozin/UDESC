# Revisão de Compiladores — Questões Abrangentes e Respostas

---

## Questão 1: Fases do Compilador e Tratamento de Erros

**Enunciado:** 
Considere um programa em linguagem C que contenha um erro léxico, um erro sintático e um erro semântico estático. 
* a) Explique em qual fase do compilador cada um desses três tipos de erros é detectado e qual componente (ex: *scanner*, *parser* ou analisador semântico) é responsável por essa detecção.
* b) Dê um exemplo de código para cada um desses erros e justifique por que eles não podem ser detectados nas fases anteriores.

**Resposta:**
* a) 
  * **Erro Léxico:** Detectado na **Análise Léxica** pelo componente chamado ***scanner***. Ele ocorre quando aparece um caractere ou uma sequência de caracteres que não forma nenhum token válido na gramática da linguagem (ex: um número malformado como `1A`, onde `A` mistura-se com o literal numérico).
  * **Erro Sintático:** Detectado na **Análise Sintática** pelo componente chamado ***parser***. Ele ocorre quando os tokens válidos estão dispostos em uma ordem que viola as regras gramaticais da linguagem (ex: esquecer de fechar um parêntese ou omitir uma chave `{` em uma estrutura de controle).
  * **Erro Semântico Estático:** Detectado na **Análise Semântica** pelo analisador semântico, utilizando a **Tabela de Símbolos**. Ele ocorre quando o código obedece à sintaxe, mas o significado é inválido (ex: usar uma variável que nunca foi declarada, somar uma string com um ponteiro de forma inválida, ou violar regras de tipos).
* b) 
  * *Exemplo Léxico:* `int x = 10$;` (o caractere `$` não pertence ao alfabeto da linguagem). Não pode ser detectado antes porque o *scanner* é a primeira fase que lê os caracteres brutos; as fases seguintes só enxergam tokens já formados.
  * *Exemplo Sintático:* `while (i <= 5` (sem fechar o parêntese). Não pode ser detectado pelo *scanner* porque todos os tokens individualmente (`while`, `(`, `i`, `<=`, `5`) são válidos; apenas a estrutura gramatical falhou.
  * *Exemplo Semântico:* `v[i] = 10;` onde `v` e `i` foram declarados corretamente, mas `i` é do tipo `float` e em algumas linguagens estáticas o índice de um array precisa obrigatoriamente ser inteiro, ou a variável `v` nunca foi declarada. O *parser* aceita a estrutura da atribuição, mas o analisador semântico precisa consultar a Tabela de Símbolos para validar os tipos e a declaração prévia.

---

## Questão 2: Escopo, Alocação de Memória e Tabela de Símbolos

**Enunciado:** 
Durante a execução de um programa, diferentes áreas de memória são utilizadas com base no tempo de vida e na forma de alocação das variáveis. 
* a) Descreva as principais áreas de memória (como Estática, Pilha e *Heap*), indicando como a alocação e a liberação ocorrem em cada uma e dê exemplos em linguagem C.
* b) Explique o conceito de **escopo léxico** e discuta qual é o papel fundamental da **Tabela de Símbolos** na validação desses escopos e tipos durante a análise semântica.

**Resposta:**
* a) 
  * **Memória Estática:** 
    * *Alocação:* Feita pelo **compilador** antes da execução do programa (o espaço é fixo na imagem do executável).
    * *Liberação:* No encerramento total do programa.
    * *Exemplo em C:* Variáveis globais ou variáveis locais declaradas com a palavra-chave `static` (ex: `static int contador = 0;`).
  * **Pilha (Stack):** 
    * *Alocação e Liberação:* Feitas de forma **automática** pelo sistema/função. Quando uma função é chamada, seus parâmetros e variáveis locais são empilhados; assim que a função retorna, a pilha é desempilhada automaticamente.
    * *Exemplo em C:* Variáveis locais comuns de funções (ex: `int x = 5;` dentro de uma função).
  * **Heap (Monte):** 
    * *Alocação e Liberação:* Feitas de forma **manual** pelo programador por meio de funções específicas.
    * *Exemplo em C:* Alocação dinâmica usando `malloc()` / `calloc()` e liberação explícita usando `free()`.
* b) 
  * **Escopo Léxico (ou Estático):** É a regra pela qual a visibilidade de um identificador (variável, função) é determinada exclusivamente pela estrutura textual do código-fonte (onde o bloco de código foi escrito e delimitado por chaves/escopos), sem depender de como o programa é executado.
  * **Papel da Tabela de Símbolos:** Durante a análise semântica, o compilador consulta a tabela de símbolos para verificar se um nome acessado está visível no escopo léxico atual. A tabela armazena o nome, tipo, categoria e informações de escopo/aninhamento, permitindo que o compilador impeça o uso de variáveis fora de sua região de visibilidade e realize a checagem de tipos estáticos.

---

## Questão 3: Verificação de Tipos, Passagem de Parâmetros e Vínculos

**Enunciado:** 
No contexto de linguagens de programação, o comportamento das variáveis e métodos pode ser resolvido estaticamente ou dinamicamente.
* a) Diferencie verificação estática de verificação dinâmica de tipos, apontando vantagens e desvantagens de cada abordagem.
* b) Explique a diferença entre passagem de parâmetros **por valor** e **por referência**. Utilizando a linguagem Java como exemplo, explique por que uma função de troca (*swap*) de variáveis primitivas não funciona e como o comportamento difere ao manipular o conteúdo de objetos.
* c) Explique a diferença entre **vínculo estático** e **vínculo dinâmico** (*static vs. dynamic binding*) na chamada de métodos em Orientação a Objetos.

**Resposta:**
* a) 
  * **Verificação Estática:** Ocorre em **tempo de compilação**. O tipo de cada variável e expressão é checado antes de o programa rodar. 
    * *Vantagens:* Erros de tipo são pegos precocemente; gera código executável mais eficiente e rápido (sem checagens em tempo de execução).
    * *Desvantagens:* Torna a linguagem mais rígida e burocrática para escrever código rápido.
  * **Verificação Dinâmica:** Ocorre em **tempo de execução** (*runtime*). A variável carrega a etiqueta do seu tipo junto com o valor, e as checagens são feitas na hora em que a operação é executada.
    * *Vantagens:* Maior flexibilidade e desenvolvimento mais ágil (suporta *duck typing*).
    * *Desvantagens:* Erros de tipo só aparecem quando o usuário atinge o trecho específico de código em execução; o desempenho cai devido ao custo das checagens contínuas.
* b) 
  * **Passagem por valor:** O parâmetro formal recebe uma cópia do valor do argumento. Modificar o parâmetro interno não altera a variável original do chamador.
  * **Passagem por referência:** O parâmetro formal é um alias (endereço direto) da variável original; qualquer alteração reflete imediatamente no chamador.
  * **Em Java:** **Sempre existe apenas a passagem por valor.** 
    * Para **tipos primitivos** (`int`, `double`), copia-se o valor real; logo, um método `swap(int a, int b)` recebe apenas cópias e não consegue trocar os originais de lugar.
    * Para **objetos**, o que se copia é o **valor da referência** (o endereço de memória). Se o método altera o conteúdo interno do objeto apontado (ex: `v[0] = 99`), o chamador enxerga a mudança porque ambos apontam para o mesmo objeto na memória. No entanto, se o parâmetro interno for reatribuído para apontar para outro objeto (ex: `v = new int[]{7}`), a cópia da referência muda, mas a variável original do chamador continua apontando para o objeto antigo.
* c) 
  * **Vínculo Estático (*Static Binding*):** O método a ser chamado é determinado na **compilação** com base no **tipo declarado** da variável. Utilizado para métodos privados, estáticos, finais ou sobrecarregados (*overloading*).
  * **Vínculo Dinâmico (*Dynamic Binding*):** O método a ser chamado é determinado em **tempo de execução** com base no **objeto real** instanciado na memória (frequentemente implementado via tabela de ponteiros de métodos ou *vtable*). Utilizado para métodos sobrescritos (*overriding*) em polimorfismo.

---

## Questão 4: Gramáticas, Árvores Sintáticas e Ambiguidade

**Enunciado:** 
A análise sintática transforma a sequência de tokens em uma estrutura hierárquica guiada por uma gramática livre de contexto (muitas vezes descrita em BNF).
* a) O que é uma Árvore Sintática Abstrata (AST) e qual é a sua utilidade em comparação com a árvore de derivação concreta?
* b) Dada uma gramática para expressões pós-fixadas ou infixas, explique como conflitos de *shift/reduce* ou ambiguidade podem surgir na construção de tabelas de análise sintática e como métodos como $LR(0)$, $SLR(1)$ e $LALR(1)$ lidam com essas restrições.

**Resposta:**
* a) 
  * **Árvore Sintática Abstrata (AST):** É uma representação simplificada e estruturada em forma de árvore da sintaxe do código-fonte, onde detalhes puramente estruturais e redundantes da gramática concreta (como parênteses explícitos, pontos e vírgulas e palavras-chave de pontuação) são omitidos, mantendo apenas as operações e operandos essenciais para a interpretação semântica.
  * **Utilidade comparativa:** A árvore de derivação concreta (parse tree) reflete exatamente cada passo da derivação gramatical e costuma ser grande e cheia de nós vazios/auxiliares. A AST é muito mais limpa, facilitando enormemente as fases seguintes de análise semântica e geração de código intermediário.
* b) 
  * **Conflitos na Análise Sintática:** 
    * *Shift/Reduce:* Ocorre quando o analisador sintático não sabe se deve avançar lendo o próximo token (*shift*) ou aplicar uma regra de redução (*reduce*) com base no topo da pilha e no símbolo atual.
    * *Reduce/Reduce:* Ocorre quando há duas regras de produção diferentes aplicáveis ao mesmo estado e conjunto de lookahead.
  * **Como os métodos lidam com isso:**
    * $LR(0)$ constrói autômatos de itens sem nenhum símbolo de antecipação (*lookahead*), gerando muitos conflitos em gramáticas reais.
    * $SLR(1)$ utiliza os conjuntos de $Follow$ dos não-terminais para resolver ambiguidades e reduzir conflitos, limitando a tomada de decisão a um token de antecipação.
    * $LALR(1)$ mescla estados equivalentes do $LR(1)$ para comprimir o tamanho da tabela mantendo uma excelente capacidade de resolução de conflitos sem o consumo excessivo de memória exigido pelo $LR(1)$ puro.

---

## Questão 5: Tradução Dirigida pela Sintaxe e Modelos de Execução (Interpretadores vs. Compiladores vs. JIT)

**Enunciado:** 
* a) Explique em que momento o código-fonte é traduzido para código executável em três modelos distintos de execução: um sistema baseado em **interpretação**, um **compilador tradicional** (Ahead-of-Time) e um **compilador JIT** (*Just-In-Time*).
* b) No contexto da **Tradução Dirigida pela Sintaxe** (utilizada durante a análise sintática), explique como ações semânticas acopladas às produções de uma gramática (como em analisadores baseados em $LR$) permitem gerar códigos intermediários ou saídas formatadas (como código Assembly ou pós-fixado) à medida que a árvore é percorrida.

**Resposta:**
* a) 
  * **Sistema Baseado em Interpretação:** O código-fonte não é traduzido previamente para código de máquina executável. Ele é lido, analisado e executado instrução por instrução em **tempo de execução** (*runtime*) por um interpretador.
  * **Compilador Tradicional (Ahead-of-Time - AOT):** Todo o código-fonte é traduzido de uma só vez para código de máquina nativo **antes** da execução do programa (em tempo de compilação), gerando um arquivo executável pronto para rodar diretamente no S.O.
  * **Compilador JIT (Just-In-Time):** O código é inicialmente compilado para uma representação intermediária independente de plataforma (como o bytecode da JVM ou CLR). Durante a **execução** (*runtime*), o compilador JIT identifica blocos de código frequentemente executados (*hotspots*) e os compila dinamicamente para código de máquina nativo em tempo de execução para otimizar a performance.
* b) 
  * **Tradução Dirigida pela Sintaxe (TDS):** Associa regras semânticas (fragmentos de código ou ações) às produções de uma gramática livre de contexto.
  * **Funcionamento:** Em analisadores *bottom-up* (como os baseados em tabelas $LR$), quando uma redução é disparada (ou seja, quando o lado direito de uma produção é reconhecido no topo da pilha), a ação semântica correspondente é executada imediatamente. Isso permite emitir saídas formatadas de maneira incremental (como imprimir operadores pós-fixados ou gerar instruções de código intermediário/assembly) à medida que a estrutura sintática é sintetizada da base para o topo da árvore de análise.
