/*
 * desempenho.c
 * Carrega o dataset_v1.csv, seleciona aleatoriamente subconjuntos de tamanhos
 * definidos, insere cada subconjunto em uma HeapPQ e calcula a média de iterações
 * de heapify-up por inserção.
 * Saída: resultados.csv  (tamanho, media_iteracoes)
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include "heap_pq.h"

#define MAX_RECORDS 10000
#define NUM_BASES   18

static const int BASE_SIZES[NUM_BASES] = {
    500, 1000, 1500, 2000, 2500, 3000, 3500, 4000,
    4500, 5000, 5500, 6000, 6500, 7000, 7500, 8000,
    8500, 9000
};

/* Fisher-Yates shuffle nos índices */
static void shuffle(int *arr, int n) {
    for (int i = n - 1; i > 0; i--) {
        int j = rand() % (i + 1);
        int tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
}

int main(int argc, char *argv[]) {
    const char *csv_path = (argc > 1) ? argv[1] : "dataset_v1.csv";
    const char *out_path = (argc > 2) ? argv[2] : "resultados.csv";

    /* ----- 1. Carregar todos os registros ----- */
    FILE *f = fopen(csv_path, "r");
    if (!f) {
        fprintf(stderr, "Erro ao abrir '%s'\n", csv_path);
        return 1;
    }

    Item *records = (Item *)malloc(MAX_RECORDS * sizeof(Item));
    if (!records) { perror("malloc"); fclose(f); return 1; }

    char line[512];
    /* pula cabeçalho */
    if (!fgets(line, sizeof(line), f)) {
        fprintf(stderr, "Arquivo vazio.\n");
        free(records); fclose(f); return 1;
    }

    int total = 0;
    while (total < MAX_RECORDS && fgets(line, sizeof(line), f)) {
        Item it = item_from_csv_line(line);
        if (it.matricula != 0)
            records[total++] = it;
    }
    fclose(f);
    printf("Total de registros carregados: %d\n", total);

    /* ----- 2. Preparar vetor de índices para shuffle ----- */
    int *indices = (int *)malloc(total * sizeof(int));
    if (!indices) { perror("malloc"); free(records); return 1; }
    for (int i = 0; i < total; i++) indices[i] = i;

    /* ----- 3. Arquivo de saída ----- */
    FILE *out = fopen(out_path, "w");
    if (!out) {
        fprintf(stderr, "Erro ao criar '%s'\n", out_path);
        free(records); free(indices); return 1;
    }
    fprintf(out, "tamanho,media_iteracoes\n");

    srand((unsigned)time(NULL));

    /* ----- 4. Para cada base ----- */
    for (int b = 0; b < NUM_BASES; b++) {
        int n = BASE_SIZES[b];
        if (n > total) {
            printf("Base %d ignorada (total=%d)\n", n, total);
            continue;
        }

        /* Seleciona n índices aleatórios */
        shuffle(indices, total);

        /* Insere na heap e acumula iterações */
        HeapPQ heap;
        hpq_init(&heap);

        long long somaIter = 0;
        for (int i = 0; i < n; i++) {
            int iter = hpq_insert(&heap, records[indices[i]]);
            if (iter < 0) {
                fprintf(stderr, "Heap cheia na base %d\n", n);
                break;
            }
            somaIter += iter;
        }

        double media = (double)somaIter / n;
        fprintf(out, "%d,%.6f\n", n, media);
        printf("Base %5d → média iterações = %.6f\n", n, media);
        fflush(stdout);
    }

    fclose(out);
    free(records);
    free(indices);

    printf("\nResultados salvos em '%s'\n", out_path);
    return 0;
}
