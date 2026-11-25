#ifndef HEAP_PQ_H
#define HEAP_PQ_H

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_HEAP_SIZE 10001
#define MAX_STR 100

/* Estrutura do registro conforme dataset_v1.csv */
typedef struct {
    char nome[MAX_STR];
    long long matricula;  /* prioridade */
    int ranking;
    char curso[MAX_STR];
} Item;

/* Estrutura da Heap Priority Queue (max-heap baseado em matricula) */
typedef struct {
    Item data[MAX_HEAP_SIZE];
    int size;
    long long totalIteracoes; /* acumulador de iterações de heapify */
    long long numInsercoes;   /* contador de inserções */
} HeapPQ;

/* Interface (mesma da FDE-prioridade) */
void    hpq_init       (HeapPQ *h);
int     hpq_isEmpty    (HeapPQ *h);
int     hpq_isFull     (HeapPQ *h);
/* retorna número de iterações do heapify-up */
int     hpq_insert     (HeapPQ *h, Item item);
Item    hpq_getMax     (HeapPQ *h);
Item    hpq_removeMax  (HeapPQ *h);
void    hpq_print      (HeapPQ *h);
int     hpq_size       (HeapPQ *h);

/* Utilitário */
void item_print(Item *it);
Item item_from_csv_line(const char *line);

#endif /* HEAP_PQ_H */
