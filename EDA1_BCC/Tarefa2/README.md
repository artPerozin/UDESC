# Heap Priority Queue — EDA-BCC

Implementação completa em C de uma **Max-Heap Priority Queue**, com análise experimental de desempenho usando o `dataset_v1.csv` (10.000 registros).

---

## Estrutura do projeto

```
heap_pq/
├── heap_pq.h        # Interface (estruturas e protótipos)
├── heap_pq.c        # Implementação da Heap Priority Queue
├── menu.c           # Aplicação interativa com menu (item 2.2)
├── desempenho.c     # Experimento de desempenho (item 2.3)
├── analise.py       # Análise e gráfico com numpy.polyfit (item 3)
├── Makefile         # Compilação
├── tests.sh         # Testes automatizados
└── dataset_v1.csv   # Dataset fornecido (copie para esta pasta)
```

---

## Pré-requisitos

| Ferramenta | Versão mínima |
|------------|---------------|
| gcc        | 9+            |
| make       | qualquer      |
| Python 3   | 3.8+          |
| numpy      | qualquer      |
| matplotlib | qualquer      |

### Instalar dependências Python (Ubuntu/Debian)

```bash
pip install numpy matplotlib --break-system-packages
# ou em um virtualenv:
python3 -m venv venv && source venv/bin/activate
pip install numpy matplotlib
```

---

## Como compilar

```bash
# Dentro da pasta heap_pq/
make
```

Serão gerados dois executáveis: `menu` e `desempenho`.

Para limpar:

```bash
make clean
```

---

## Como executar

### 1. Preparar o dataset

Copie o arquivo `dataset_v1.csv` para dentro da pasta `heap_pq/`:

```bash
cp /caminho/para/dataset_v1.csv .
```

---

### 2. Menu interativo (item 2.2)

```bash
./menu
```

Opções disponíveis:

```
1. Inserir item manualmente
2. Remover item de maior prioridade
3. Consultar item de maior prioridade
4. Verificar se a fila está vazia
5. Verificar se a fila está cheia
6. Exibir tamanho da fila
7. Imprimir todos os itens
8. Carregar dados do arquivo CSV
0. Sair
```

**Exemplo de sessão:**

```
Opção: 8
Caminho do arquivo CSV: dataset_v1.csv
[OK] 10000 itens carregados. Fila com 10000 itens.

Opção: 3
[OK] Item de maior prioridade: Nome=...  Matricula=999...  Ranking=...  Curso=...

Opção: 2
[OK] Item removido: ...

Opção: 0
Saindo...
```

---

### 3. Experimento de desempenho (item 2.3)

```bash
./desempenho dataset_v1.csv resultados.csv
```

O programa:
- Carrega todos os registros do CSV
- Para cada tamanho de base (500, 1000, …, 9000):
  - Seleciona aleatoriamente N registros (Fisher-Yates shuffle)
  - Insere todos em uma HeapPQ
  - Calcula a **média de iterações de heapify-up** por inserção
- Salva os resultados em `resultados.csv`

**Formato do arquivo de saída:**

```
tamanho,media_iteracoes
500,2.242000
1000,2.306000
...
9000,2.297333
```

---

### 4. Análise e gráfico (item 3)

```bash
python3 analise.py resultados.csv grafico_heap.png
```

Gera:
- **`grafico_heap.png`** — dois gráficos:
  - Médias medidas + curvas ajustadas O(1), O(log n), O(n)
  - Linearização: médias vs log₂(n)
- Análise textual no terminal com R² de cada ajuste

---

## Como rodar os testes automatizados

```bash
bash tests.sh dataset_v1.csv
```

O script executa **26 testes** divididos em três grupos:

| Grupo | Testes |
|-------|--------|
| Testes unitários em C (compile & run) | 15 |
| Testes com dataset_v1.csv real | 6 |
| Testes do menu interativo via stdin | 5 |

Saída esperada ao final:

```
>>> Resumo
  Total : 26
  Passou: 26
  Falhou: 0

Todos os testes passaram!
```

> **Nota:** Os testes com CSV são automaticamente ignorados se `dataset_v1.csv` não for encontrado.

---

## Detalhes da implementação

### Estrutura da Heap

- **Array 1-based**: índice 0 não é usado; raiz em `data[1]`.
- **Max-Heap** com prioridade pelo campo `matricula`.
- Tamanho máximo: `MAX_HEAP_SIZE - 1 = 10000` itens.

### Operações e complexidades

| Operação       | Pior caso | Amortizado |
|----------------|-----------|------------|
| `hpq_insert`   | O(log n)  | O(1)       |
| `hpq_removeMax`| O(log n)  | O(log n)   |
| `hpq_getMax`   | O(1)      | O(1)       |
| `hpq_isEmpty`  | O(1)      | O(1)       |
| `hpq_isFull`   | O(1)      | O(1)       |
| `hpq_size`     | O(1)      | O(1)       |

### Interface pública (heap_pq.h)

```c
void hpq_init      (HeapPQ *h);
int  hpq_isEmpty   (HeapPQ *h);
int  hpq_isFull    (HeapPQ *h);
int  hpq_insert    (HeapPQ *h, Item item); /* retorna nº iterações */
Item hpq_getMax    (HeapPQ *h);
Item hpq_removeMax (HeapPQ *h);
void hpq_print     (HeapPQ *h);
int  hpq_size      (HeapPQ *h);
```

---

## Análise dos resultados

Com o `dataset_v1.csv` (10.000 registros aleatórios), a média de iterações de heapify-up por inserção ficou em **~2.26 iterações**, praticamente constante para todos os tamanhos de base testados (500 a 9000 elementos).

Isso confirma o que a literatura descreve:

> Embora o pior caso de uma inserção na heap binária seja **O(log n)**, o custo **amortizado médio é O(1)**.

A probabilidade de um novo elemento precisar "subir" `k` níveis na heap decresce exponencialmente com `k` (o nó precisa ser maior que todos os seus `k` ancestrais), fazendo com que a média de subidas convirja para uma constante independente de `n`.

Os ajustes de curva via `numpy.polyfit` corroboram esse resultado: o R² dos ajustes O(1) e O(log n) são próximos entre si e bem maiores do que O(n), indicando que o comportamento é essencialmente constante.

---

## Reprodutibilidade

- Use sempre a **mesma máquina** para os testes de desempenho.
- Não execute outros processos pesados em paralelo.
- A seleção aleatória usa `srand(time(NULL))`, portanto os valores exatos variam entre execuções, mas a tendência (média constante) é sempre a mesma.
