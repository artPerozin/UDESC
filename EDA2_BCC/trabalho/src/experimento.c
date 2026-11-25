/*
 * Experimento: esforço computacional de adição e remoção em árvores AVL,
 * rubro-negra e B (ordens 1, 5 e 10), para conjuntos de 1 a N chaves
 * aleatórias, com média sobre várias amostras.
 *
 * Uso: ./experimento [N=10000] [amostras=10] [passo_remocao=1] [semente=2024] > saida.csv
 *
 * Adição:  para cada amostra, as chaves (permutação aleatória de 1..N, gerada
 *          com rand) são inseridas uma a uma; o esforço acumulado após a n-ésima
 *          inserção é exatamente o esforço de construir um conjunto de n chaves.
 * Remoção: para cada tamanho n, constrói-se a árvore com as n primeiras chaves
 *          da amostra (esforço descartado) e removem-se as n chaves em ordem
 *          aleatória, medindo o esforço total da remoção.
 */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <omp.h>
#include "avl.h"
#include "rubro_negra.h"
#include "arvore_b.h"
#include "contador.h"

#define NEST 5

typedef struct {
    const char *nome;
    void *(*criar)(void);
    void (*inserir)(void *, int);
    void (*remover)(void *, int);
    void (*destruir)(void *);
} Estrutura;

/* Adaptadores para uma interface uniforme (void *) */
static void *avl_c(void) { return avl_criar(); }
static void avl_i(void *t, int k) { avl_inserir(t, k); }
static void avl_r(void *t, int k) { avl_remover(t, k); }
static void avl_d(void *t) { avl_destruir(t); }
static void *rn_c(void) { return rn_criar(); }
static void rn_i(void *t, int k) { rn_inserir(t, k); }
static void rn_r(void *t, int k) { rn_remover(t, k); }
static void rn_d(void *t) { rn_destruir(t); }
static void b_i(void *t, int k) { b_inserir(t, k); }
static void b_r(void *t, int k) { b_remover(t, k); }
static void b_d(void *t) { b_destruir(t); }
static void *b1_c(void) { return b_criar(1); }
static void *b5_c(void) { return b_criar(5); }
static void *b10_c(void) { return b_criar(10); }

static const Estrutura EST[NEST] = {
    {"AVL", avl_c, avl_i, avl_r, avl_d},
    {"Rubro-negra", rn_c, rn_i, rn_r, rn_d},
    {"B ordem 1", b1_c, b_i, b_r, b_d},
    {"B ordem 5", b5_c, b_i, b_r, b_d},
    {"B ordem 10", b10_c, b_i, b_r, b_d},
};

static void embaralha(int *v, int n) {
    for (int i = n - 1; i > 0; i--) {
        int j = rand() % (i + 1), t = v[i];
        v[i] = v[j];
        v[j] = t;
    }
}

int main(int argc, char **argv) {
    int N = argc > 1 ? atoi(argv[1]) : 10000;
    int S = argc > 2 ? atoi(argv[2]) : 10;
    int passo = argc > 3 ? atoi(argv[3]) : 1;
    unsigned semente = argc > 4 ? (unsigned)atoi(argv[4]) : 2024;

    /* tamanhos avaliados na remoção */
    int *tam = malloc(sizeof(int) * (N + 1)), ntam = 0;
    for (int n = 1; n <= N; n++)
        if (n == 1 || n % passo == 0 || n == N) tam[ntam++] = n;

    /* Chaves de cada amostra, geradas em série com rand() (reprodutível):
     * chaves[s] = permutação de 1..N (ordem de inserção);
     * ordem_rem[s] = outra permutação (define a ordem de remoção). */
    srand(semente);
    int **chaves = malloc(sizeof(int *) * S), **ordem_rem = malloc(sizeof(int *) * S), **pos = malloc(sizeof(int *) * S);
    for (int s = 0; s < S; s++) {
        chaves[s] = malloc(sizeof(int) * N);
        ordem_rem[s] = malloc(sizeof(int) * N);
        pos[s] = malloc(sizeof(int) * (N + 1));
        for (int i = 0; i < N; i++) chaves[s][i] = ordem_rem[s][i] = i + 1;
        embaralha(chaves[s], N);
        embaralha(ordem_rem[s], N);
        for (int i = 0; i < N; i++) pos[s][chaves[s][i]] = i;
    }

    /* resultados por amostra: [estrutura][amostra][tamanho][comp,rot,meta,mov] */
    unsigned long long (*ins)[4] = calloc((size_t)NEST * S * N, sizeof *ins);
    unsigned long long (*rem)[4] = calloc((size_t)NEST * S * ntam, sizeof *rem);

    #pragma omp parallel for collapse(2) schedule(dynamic, 1)
    for (int e = 0; e < NEST; e++) {
        for (int s = 0; s < S; s++) {
            const Estrutura *E = &EST[e];
            /* adição */
            void *t = E->criar();
            cnt_zera();
            for (int i = 0; i < N; i++) {
                E->inserir(t, chaves[s][i]);
                unsigned long long *r = ins[((size_t)e * S + s) * N + i];
                r[0] = cnt.comp; r[1] = cnt.rot; r[2] = cnt.meta; r[3] = cnt.mov;
            }
            E->destruir(t);

            /* remoção */
            for (int k = 0; k < ntam; k++) {
                int n = tam[k];
                t = E->criar();
                for (int i = 0; i < n; i++) E->inserir(t, chaves[s][i]);
                cnt_zera();
                for (int i = 0; i < N; i++) {
                    int c = ordem_rem[s][i];
                    if (pos[s][c] < n) E->remover(t, c);
                }
                unsigned long long *r = rem[((size_t)e * S + s) * ntam + k];
                r[0] = cnt.comp; r[1] = cnt.rot; r[2] = cnt.meta; r[3] = cnt.mov;
                E->destruir(t);
            }
        }
    }

    /* médias e desvio padrão entre as amostras */
    printf("estrutura,operacao,n,comparacoes,rotacoes,metadados,movimentos,total,desvio_total\n");
    for (int op = 0; op < 2; op++) {
        int np = op == 0 ? N : ntam;
        for (int e = 0; e < NEST; e++) {
            for (int k = 0; k < np; k++) {
                double m[4] = {0}, st = 0, st2 = 0;
                for (int s = 0; s < S; s++) {
                    unsigned long long *r = op == 0 ? ins[((size_t)e * S + s) * N + k] : rem[((size_t)e * S + s) * ntam + k];
                    double tot = 0;
                    for (int c = 0; c < 4; c++) { m[c] += r[c]; tot += r[c]; }
                    st += tot; st2 += tot * tot;
                }
                double media = st / S, var = st2 / S - media * media;
                printf("%s,%s,%d,%.2f,%.2f,%.2f,%.2f,%.2f,%.2f\n", EST[e].nome, op == 0 ? "adicao" : "remocao",
                       op == 0 ? k + 1 : tam[k], m[0] / S, m[1] / S, m[2] / S, m[3] / S, media, var > 0 ? sqrt(var) : 0.0);
            }
        }
    }
    return 0;
}
