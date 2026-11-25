/* Valida as três estruturas: após operações aleatórias confere os invariantes
 * e compara o conteúdo com um vetor de referência. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "avl.h"
#include "rubro_negra.h"
#include "arvore_b.h"
#include "contador.h"

#define N 3000
#define FALHA(msg) do { printf("FALHA: %s\n", msg); exit(1); } while (0)

static int saida[N * 2], ns;

/* ---------- AVL ---------- */
static int avl_ok(NoAVL *n, int lo, int hi) {
    if (!n) return 0;
    if (n->chave <= lo || n->chave >= hi) FALHA("AVL: ordem");
    int a = avl_ok(n->esq, lo, n->chave), b = avl_ok(n->dir, n->chave, hi);
    if (abs(a - b) > 1) FALHA("AVL: balanceamento");
    int h = 1 + (a > b ? a : b);
    if (h != n->altura) FALHA("AVL: altura armazenada");
    return h;
}
static void avl_em_ordem(NoAVL *n) { if (!n) return; avl_em_ordem(n->esq); saida[ns++] = n->chave; avl_em_ordem(n->dir); }

/* ---------- Rubro-negra ---------- */
static int rn_ok(ArvoreRN *t, NoRN *n, int lo, int hi) {
    if (n == t->nil) return 1;
    if (n->chave <= lo || n->chave >= hi) FALHA("RN: ordem");
    if (n->cor == VERMELHO && (n->esq->cor == VERMELHO || n->dir->cor == VERMELHO)) FALHA("RN: vermelho com filho vermelho");
    if (n->esq != t->nil && n->esq->pai != n) FALHA("RN: ponteiro pai");
    if (n->dir != t->nil && n->dir->pai != n) FALHA("RN: ponteiro pai");
    int a = rn_ok(t, n->esq, lo, n->chave), b = rn_ok(t, n->dir, n->chave, hi);
    if (a != b) FALHA("RN: altura negra");
    return a + (n->cor == PRETO);
}
static void rn_em_ordem(ArvoreRN *t, NoRN *n) { if (n == t->nil) return; rn_em_ordem(t, n->esq); saida[ns++] = n->chave; rn_em_ordem(t, n->dir); }

/* ---------- B ---------- */
static int b_ok(ArvoreB *t, NoB *n, int raiz, int lo, int hi) {
    int M = t->ordem;
    if (n->total > 2 * M) FALHA("B: nó cheio demais");
    if (!raiz && n->total < M) FALHA("B: nó com poucas chaves");
    if (raiz && n->total < 1 && !n->folha) FALHA("B: raiz interna vazia");
    for (int i = 0; i < n->total; i++) {
        if (n->chaves[i] <= lo || n->chaves[i] >= hi) FALHA("B: ordem");
        if (i && n->chaves[i] <= n->chaves[i - 1]) FALHA("B: ordem no nó");
    }
    if (n->folha) return 1;
    int h = -1;
    for (int i = 0; i <= n->total; i++) {
        int l = i ? n->chaves[i - 1] : lo, r = i < n->total ? n->chaves[i] : hi;
        int hh = b_ok(t, n->filhos[i], 0, l, r);
        if (h >= 0 && hh != h) FALHA("B: folhas em níveis diferentes");
        h = hh;
    }
    return h + 1;
}
static void b_em_ordem(NoB *n) {
    for (int i = 0; i < n->total; i++) {
        if (!n->folha) b_em_ordem(n->filhos[i]);
        saida[ns++] = n->chaves[i];
    }
    if (!n->folha) b_em_ordem(n->filhos[n->total]);
}

static void confere(int *ref, int nref) {
    /* ref é um conjunto ordenado por contagem: usa marcação */
    static char marca[N * 4];
    memset(marca, 0, sizeof marca);
    for (int i = 0; i < nref; i++) marca[ref[i]] = 1;
    int cont = 0;
    for (int k = 0; k < N * 4; k++) if (marca[k]) { if (cont >= ns || saida[cont] != k) FALHA("conteúdo diferente do esperado"); cont++; }
    if (cont != ns) FALHA("quantidade de chaves diferente");
}

static void embaralha(int *v, int n) { for (int i = n - 1; i > 0; i--) { int j = rand() % (i + 1), t = v[i]; v[i] = v[j]; v[j] = t; } }

int main(void) {
    srand(12345);
    int chaves[N], ref[N], nref;
    for (int i = 0; i < N; i++) chaves[i] = i * 4 + 1;

    for (int estrutura = 0; estrutura < 5; estrutura++) {
        int ordem = estrutura == 2 ? 1 : estrutura == 3 ? 5 : 10;
        const char *nome[] = {"AVL", "Rubro-negra", "B (ordem 1)", "B (ordem 5)", "B (ordem 10)"};
        ArvoreAVL *a = avl_criar(); ArvoreRN *r = rn_criar(); ArvoreB *b = b_criar(ordem);
        nref = 0;
        for (int rodada = 0; rodada < 4; rodada++) {
            embaralha(chaves, N);
            /* inserções (inclui duplicatas, que devem ser rejeitadas) */
            for (int i = 0; i < N; i++) {
                int k = chaves[i], novo = 1;
                for (int j = 0; j < nref; j++) if (ref[j] == k) { novo = 0; break; }
                int ok = estrutura == 0 ? avl_inserir(a, k) : estrutura == 1 ? rn_inserir(r, k) : b_inserir(b, k);
                if (ok != novo) FALHA("retorno de inserção");
                if (novo) ref[nref++] = k;
                if (i % 97 == 0 || i == N - 1) {
                    ns = 0;
                    if (estrutura == 0) { avl_ok(a->raiz, -1, 1 << 30); avl_em_ordem(a->raiz); }
                    else if (estrutura == 1) { if (r->raiz->cor != PRETO) FALHA("RN: raiz vermelha"); rn_ok(r, r->raiz, -1, 1 << 30); rn_em_ordem(r, r->raiz); }
                    else { b_ok(b, b->raiz, 1, -1, 1 << 30); b_em_ordem(b->raiz); }
                    confere(ref, nref);
                }
            }
            /* remoções: metade das chaves presentes + chaves ausentes */
            embaralha(chaves, N);
            for (int i = 0; i < N; i++) {
                int k = i % 3 == 0 ? chaves[i] + 1 : chaves[i]; /* chaves+1 nunca existem */
                int existe = 0, pos = -1;
                for (int j = 0; j < nref; j++) if (ref[j] == k) { existe = 1; pos = j; break; }
                if (rodada == 3 && i % 3 != 0) { /* última rodada esvazia tudo */ }
                else if (i % 2 && rodada < 3) continue;
                int ok = estrutura == 0 ? avl_remover(a, k) : estrutura == 1 ? rn_remover(r, k) : b_remover(b, k);
                if (ok != existe) FALHA("retorno de remoção");
                if (existe) ref[pos] = ref[--nref];
                if (i % 97 == 0 || i == N - 1) {
                    ns = 0;
                    if (estrutura == 0) { avl_ok(a->raiz, -1, 1 << 30); avl_em_ordem(a->raiz); }
                    else if (estrutura == 1) { if (r->raiz != r->nil && r->raiz->cor != PRETO) FALHA("RN: raiz vermelha"); rn_ok(r, r->raiz, -1, 1 << 30); rn_em_ordem(r, r->raiz); }
                    else { b_ok(b, b->raiz, 1, -1, 1 << 30); b_em_ordem(b->raiz); }
                    confere(ref, nref);
                }
            }
        }
        /* remove o restante e confere que ficou vazia */
        for (int j = 0; j < nref; j++) estrutura == 0 ? avl_remover(a, ref[j]) : estrutura == 1 ? rn_remover(r, ref[j]) : b_remover(b, ref[j]);
        ns = 0;
        if (estrutura == 0) avl_em_ordem(a->raiz); else if (estrutura == 1) rn_em_ordem(r, r->raiz); else b_em_ordem(b->raiz);
        if (ns != 0) FALHA("árvore não ficou vazia");
        avl_destruir(a); rn_destruir(r); b_destruir(b);
        printf("%-14s OK\n", nome[estrutura]);
    }
    return 0;
}
