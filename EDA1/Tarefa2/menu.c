#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "heap_pq.h"

static HeapPQ heap;

static void menu_print(void) {
    printf("\n========================================\n");
    printf("   Heap Priority Queue – Menu Principal\n");
    printf("========================================\n");
    printf(" 1. Inserir item manualmente\n");
    printf(" 2. Remover item de maior prioridade\n");
    printf(" 3. Consultar item de maior prioridade\n");
    printf(" 4. Verificar se a fila está vazia\n");
    printf(" 5. Verificar se a fila está cheia\n");
    printf(" 6. Exibir tamanho da fila\n");
    printf(" 7. Imprimir todos os itens\n");
    printf(" 8. Carregar dados do arquivo CSV\n");
    printf(" 0. Sair\n");
    printf("========================================\n");
    printf("Opção: ");
}

static void read_string(const char *prompt, char *buf, int max) {
    printf("%s", prompt);
    fgets(buf, max, stdin);
    buf[strcspn(buf, "\n")] = '\0';
}

static void op_insert(void) {
    Item it;
    memset(&it, 0, sizeof(it));

    read_string("Nome      : ", it.nome,  MAX_STR);
    read_string("Curso     : ", it.curso, MAX_STR);

    printf("Matricula : ");
    scanf("%lld", &it.matricula);
    printf("Ranking   : ");
    scanf("%d",   &it.ranking);
    /* limpa buffer */
    int c; while ((c = getchar()) != '\n' && c != EOF);

    int iter = hpq_insert(&heap, it);
    if (iter < 0)
        printf("[ERRO] Fila cheia!\n");
    else {
        printf("[OK] Item inserido. Iterações de heapify-up: %d\n", iter);
    }
}

static void op_remove(void) {
    if (hpq_isEmpty(&heap)) {
        printf("[AVISO] Fila vazia.\n");
        return;
    }
    Item it = hpq_removeMax(&heap);
    printf("[OK] Item removido: ");
    item_print(&it);
}

static void op_get_max(void) {
    if (hpq_isEmpty(&heap)) {
        printf("[AVISO] Fila vazia.\n");
        return;
    }
    Item it = hpq_getMax(&heap);
    printf("[OK] Item de maior prioridade: ");
    item_print(&it);
}

static void op_load_csv(void) {
    char path[512];
    read_string("Caminho do arquivo CSV: ", path, sizeof(path));

    FILE *f = fopen(path, "r");
    if (!f) {
        printf("[ERRO] Não foi possível abrir '%s'.\n", path);
        return;
    }

    char line[512];
    /* pula cabeçalho */
    if (!fgets(line, sizeof(line), f)) { fclose(f); return; }

    int count = 0, erros = 0;
    while (fgets(line, sizeof(line), f)) {
        Item it = item_from_csv_line(line);
        if (it.matricula == 0) { erros++; continue; }
        if (hpq_insert(&heap, it) < 0) { erros++; break; }
        count++;
    }
    fclose(f);
    printf("[OK] %d itens carregados (%d ignorados). Fila com %d itens.\n",
           count, erros, hpq_size(&heap));
}

int main(void) {
    hpq_init(&heap);

    int opt;
    do {
        menu_print();
        if (scanf("%d", &opt) != 1) { opt = -1; }
        int c; while ((c = getchar()) != '\n' && c != EOF);

        switch (opt) {
            case 1: op_insert();   break;
            case 2: op_remove();   break;
            case 3: op_get_max();  break;
            case 4: printf("Vazia: %s\n", hpq_isEmpty(&heap) ? "SIM" : "NÃO"); break;
            case 5: printf("Cheia: %s\n", hpq_isFull(&heap)  ? "SIM" : "NÃO"); break;
            case 6: printf("Tamanho: %d\n", hpq_size(&heap)); break;
            case 7: hpq_print(&heap); break;
            case 8: op_load_csv(); break;
            case 0: printf("Saindo...\n"); break;
            default: printf("[AVISO] Opção inválida.\n"); break;
        }
    } while (opt != 0);

    return 0;
}
