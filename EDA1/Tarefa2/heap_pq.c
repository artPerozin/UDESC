#include "heap_pq.h"

/* ------------------------------------------------------------------ */
/*  Funções auxiliares internas                                        */
/* ------------------------------------------------------------------ */

static void swap(Item *a, Item *b) {
    Item tmp = *a;
    *a = *b;
    *b = tmp;
}

/* Heapify-up (sift-up): restaura a propriedade após inserção.
   Retorna o número de iterações do laço. */
static int heapify_up(HeapPQ *h, int idx) {
    int iter = 0;
    while (idx > 1) {
        iter++;
        int parent = idx / 2;
        if (h->data[parent].matricula < h->data[idx].matricula) {
            swap(&h->data[parent], &h->data[idx]);
            idx = parent;
        } else {
            break;
        }
    }
    return iter;
}

/* Heapify-down (sift-down): restaura a propriedade após remoção. */
static void heapify_down(HeapPQ *h, int idx) {
    int largest;
    while (1) {
        int left  = 2 * idx;
        int right = 2 * idx + 1;
        largest = idx;

        if (left  <= h->size && h->data[left].matricula  > h->data[largest].matricula)
            largest = left;
        if (right <= h->size && h->data[right].matricula > h->data[largest].matricula)
            largest = right;

        if (largest != idx) {
            swap(&h->data[idx], &h->data[largest]);
            idx = largest;
        } else {
            break;
        }
    }
}

/* ------------------------------------------------------------------ */
/*  Interface pública                                                  */
/* ------------------------------------------------------------------ */

void hpq_init(HeapPQ *h) {
    h->size           = 0;
    h->totalIteracoes = 0;
    h->numInsercoes   = 0;
    /* índice 0 não é usado (heap 1-based) */
    memset(h->data, 0, sizeof(h->data));
}

int hpq_isEmpty(HeapPQ *h) {
    return h->size == 0;
}

int hpq_isFull(HeapPQ *h) {
    return h->size >= MAX_HEAP_SIZE - 1;
}

int hpq_size(HeapPQ *h) {
    return h->size;
}

/* Insere item; retorna número de iterações do heapify-up (-1 se cheia) */
int hpq_insert(HeapPQ *h, Item item) {
    if (hpq_isFull(h)) return -1;

    h->size++;
    h->data[h->size] = item;

    int iter = heapify_up(h, h->size);

    h->totalIteracoes += iter;
    h->numInsercoes++;

    return iter;
}

/* Retorna o item de maior prioridade sem remover */
Item hpq_getMax(HeapPQ *h) {
    if (hpq_isEmpty(h)) {
        fprintf(stderr, "Erro: heap vazia em hpq_getMax\n");
        Item empty;
        memset(&empty, 0, sizeof(empty));
        return empty;
    }
    return h->data[1];
}

/* Remove e retorna o item de maior prioridade */
Item hpq_removeMax(HeapPQ *h) {
    if (hpq_isEmpty(h)) {
        fprintf(stderr, "Erro: heap vazia em hpq_removeMax\n");
        Item empty;
        memset(&empty, 0, sizeof(empty));
        return empty;
    }
    Item max = h->data[1];
    h->data[1] = h->data[h->size];
    h->size--;
    if (h->size > 0)
        heapify_down(h, 1);
    return max;
}

/* Imprime todos os itens da heap (ordem interna do array) */
void hpq_print(HeapPQ *h) {
    printf("HeapPQ [tamanho=%d]:\n", h->size);
    for (int i = 1; i <= h->size; i++) {
        printf("  [%d] ", i);
        item_print(&h->data[i]);
    }
}

/* ------------------------------------------------------------------ */
/*  Utilitários de Item                                                */
/* ------------------------------------------------------------------ */

void item_print(Item *it) {
    printf("Nome=%-20s Matricula=%-10lld Ranking=%-5d Curso=%s\n",
           it->nome, it->matricula, it->ranking, it->curso);
}

/* Parseia uma linha CSV: Nome,Matricula,Ranking,Curso */
Item item_from_csv_line(const char *line) {
    Item it;
    memset(&it, 0, sizeof(it));

    char buf[512];
    strncpy(buf, line, sizeof(buf) - 1);
    buf[sizeof(buf) - 1] = '\0';

    /* Remove '\r' e '\n' */
    char *p = buf + strlen(buf) - 1;
    while (p >= buf && (*p == '\r' || *p == '\n')) *p-- = '\0';

    char *tok = strtok(buf, ",");
    if (!tok) return it;
    strncpy(it.nome, tok, MAX_STR - 1);

    tok = strtok(NULL, ",");
    if (!tok) return it;
    it.matricula = atoll(tok);

    tok = strtok(NULL, ",");
    if (!tok) return it;
    it.ranking = atoi(tok);

    tok = strtok(NULL, ",");
    if (!tok) return it;
    strncpy(it.curso, tok, MAX_STR - 1);

    return it;
}
