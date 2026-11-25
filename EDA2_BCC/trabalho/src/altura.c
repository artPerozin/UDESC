/* Altura média (10 amostras) das árvores após inserir N chaves aleatórias.
 * Uso: ./altura [N=10000] [amostras=10] [semente=2024] */
#include <stdio.h>
#include <stdlib.h>
#include "avl.h"
#include "rubro_negra.h"
#include "arvore_b.h"

static int h_avl(NoAVL *n) { if (!n) return 0; int a = h_avl(n->esq), b = h_avl(n->dir); return 1 + (a > b ? a : b); }
static int h_rn(ArvoreRN *t, NoRN *n) { if (n == t->nil) return 0; int a = h_rn(t, n->esq), b = h_rn(t, n->dir); return 1 + (a > b ? a : b); }
static int h_b(NoB *n) { int h = 1; while (!n->folha) { n = n->filhos[0]; h++; } return h; }

int main(int argc, char **argv) {
    int N = argc > 1 ? atoi(argv[1]) : 10000, S = argc > 2 ? atoi(argv[2]) : 10;
    srand(argc > 3 ? atoi(argv[3]) : 2024);
    double h[5] = {0};
    int *v = malloc(sizeof(int) * N);
    for (int s = 0; s < S; s++) {
        for (int i = 0; i < N; i++) v[i] = i + 1;
        for (int i = N - 1; i > 0; i--) { int j = rand() % (i + 1), t = v[i]; v[i] = v[j]; v[j] = t; }
        ArvoreAVL *a = avl_criar(); ArvoreRN *r = rn_criar();
        ArvoreB *b1 = b_criar(1), *b5 = b_criar(5), *b10 = b_criar(10);
        for (int i = 0; i < N; i++) { avl_inserir(a, v[i]); rn_inserir(r, v[i]); b_inserir(b1, v[i]); b_inserir(b5, v[i]); b_inserir(b10, v[i]); }
        h[0] += h_avl(a->raiz); h[1] += h_rn(r, r->raiz); h[2] += h_b(b1->raiz); h[3] += h_b(b5->raiz); h[4] += h_b(b10->raiz);
        avl_destruir(a); rn_destruir(r); b_destruir(b1); b_destruir(b5); b_destruir(b10);
    }
    const char *nome[] = {"AVL", "Rubro-negra", "B ordem 1", "B ordem 5", "B ordem 10"};
    printf("estrutura,altura_media\n");
    for (int e = 0; e < 5; e++) printf("%s,%.1f\n", nome[e], h[e] / S);
    return 0;
}
