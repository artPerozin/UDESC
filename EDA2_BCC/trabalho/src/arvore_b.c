#include <stdlib.h>
#include "arvore_b.h"
#include "contador.h"

static NoB *novo_no(int folha) {
    NoB *n = calloc(1, sizeof *n);
    n->folha = folha;
    return n;
}

/* Busca linear no nó: devolve a primeira posição com chave >= k.
 * Cada chave examinada conta como uma comparação. */
static int busca(NoB *no, int k, int *achou) {
    int i = 0;
    *achou = 0;
    while (i < no->total) {
        cnt.comp++;
        if (k == no->chaves[i]) { *achou = 1; return i; }
        if (k < no->chaves[i]) break;
        i++;
    }
    return i;
}

/* Insere a chave na posição i; se filho != NULL, ele passa a ser o filho i+1. */
static void insere_em(NoB *no, int i, int chave, NoB *filho) {
    for (int j = no->total; j > i; j--) {
        no->chaves[j] = no->chaves[j - 1];
        no->filhos[j + 1] = no->filhos[j];
    }
    cnt.mov += no->total - i + 1;
    no->chaves[i] = chave;
    no->filhos[i + 1] = filho;
    no->total++;
}

/* Divide o nó com 2M+1 chaves: promove chaves[M], o nó mantém M chaves e o novo
 * nó à direita recebe as outras M. */
static NoB *divide(NoB *no, int ordem, int *promovida) {
    NoB *dir = novo_no(no->folha);
    *promovida = no->chaves[ordem];
    for (int j = 0; j < ordem; j++) dir->chaves[j] = no->chaves[ordem + 1 + j];
    if (!no->folha)
        for (int j = 0; j <= ordem; j++) dir->filhos[j] = no->filhos[ordem + 1 + j];
    dir->total = ordem;
    no->total = ordem;
    cnt.mov += ordem + 1;
    return dir;
}

/* Devolve 1 se o nó sofreu overflow e foi dividido (promovida/direita preenchidos). */
static int inserir(ArvoreB *t, NoB *no, int k, int *ok, int *promovida, NoB **direita) {
    int achou;
    int i = busca(no, k, &achou);
    if (achou) return 0;
    if (no->folha) {
        insere_em(no, i, k, NULL);
        *ok = 1;
    } else {
        int p;
        NoB *d;
        if (!inserir(t, no->filhos[i], k, ok, &p, &d)) return 0;
        insere_em(no, i, p, d);
    }
    if (no->total > 2 * t->ordem) {
        *direita = divide(no, t->ordem, promovida);
        return 1;
    }
    return 0;
}

/* Retira a posição i do nó (e o filho i+1) deslocando o restante para a esquerda. */
static void retira_de(NoB *no, int i) {
    for (int j = i; j < no->total - 1; j++) {
        no->chaves[j] = no->chaves[j + 1];
        no->filhos[j + 1] = no->filhos[j + 2];
    }
    cnt.mov += no->total - 1 - i;
    no->total--;
}

/* Restaura o mínimo de M chaves do filho i de 'no': empresta do irmão ou funde. */
static void corrige(ArvoreB *t, NoB *no, int i) {
    int M = t->ordem;
    NoB *f = no->filhos[i];
    NoB *esq = i > 0 ? no->filhos[i - 1] : NULL;
    NoB *dir = i < no->total ? no->filhos[i + 1] : NULL;

    if (esq && esq->total > M) { /* empresta do irmão esquerdo */
        for (int j = f->total; j > 0; j--) {
            f->chaves[j] = f->chaves[j - 1];
            f->filhos[j + 1] = f->filhos[j];
        }
        f->filhos[1] = f->filhos[0];
        f->chaves[0] = no->chaves[i - 1];
        if (!f->folha) f->filhos[0] = esq->filhos[esq->total];
        no->chaves[i - 1] = esq->chaves[esq->total - 1];
        esq->total--;
        f->total++;
        cnt.mov += f->total + 1;
    } else if (dir && dir->total > M) { /* empresta do irmão direito */
        f->chaves[f->total] = no->chaves[i];
        if (!f->folha) f->filhos[f->total + 1] = dir->filhos[0];
        no->chaves[i] = dir->chaves[0];
        for (int j = 0; j < dir->total - 1; j++) {
            dir->chaves[j] = dir->chaves[j + 1];
            dir->filhos[j] = dir->filhos[j + 1];
        }
        dir->filhos[dir->total - 1] = dir->filhos[dir->total];
        dir->total--;
        f->total++;
        cnt.mov += dir->total + 2;
    } else { /* funde com um irmão, descendo a chave separadora do pai */
        int j = esq ? i - 1 : i;
        NoB *a = no->filhos[j], *b = no->filhos[j + 1];
        a->chaves[a->total] = no->chaves[j];
        for (int k = 0; k < b->total; k++) a->chaves[a->total + 1 + k] = b->chaves[k];
        if (!a->folha)
            for (int k = 0; k <= b->total; k++) a->filhos[a->total + 1 + k] = b->filhos[k];
        cnt.mov += b->total + 1;
        a->total += b->total + 1;
        free(b);
        retira_de(no, j);
    }
}

/* Remove e devolve a maior chave da subárvore (usada como predecessora). */
static int extrai_maior(ArvoreB *t, NoB *no) {
    if (no->folha) return no->chaves[--no->total];
    int k = extrai_maior(t, no->filhos[no->total]);
    if (no->filhos[no->total]->total < t->ordem) corrige(t, no, no->total);
    return k;
}

static int remover(ArvoreB *t, NoB *no, int k) {
    int achou;
    int i = busca(no, k, &achou);
    if (no->folha) {
        if (!achou) return 0;
        retira_de(no, i);
        return 1;
    }
    int removeu;
    if (achou) {
        no->chaves[i] = extrai_maior(t, no->filhos[i]);
        cnt.mov++;
        removeu = 1;
    } else {
        removeu = remover(t, no->filhos[i], k);
    }
    if (removeu && no->filhos[i]->total < t->ordem) corrige(t, no, i);
    return removeu;
}

static void liberar(NoB *n) {
    if (!n) return;
    if (!n->folha)
        for (int i = 0; i <= n->total; i++) liberar(n->filhos[i]);
    free(n);
}

ArvoreB *b_criar(int ordem) {
    ArvoreB *t = malloc(sizeof *t);
    t->ordem = ordem;
    t->raiz = novo_no(1);
    return t;
}

int b_inserir(ArvoreB *t, int chave) {
    int ok = 0, p;
    NoB *d;
    if (inserir(t, t->raiz, chave, &ok, &p, &d)) {
        NoB *nova = novo_no(0);
        nova->chaves[0] = p;
        nova->filhos[0] = t->raiz;
        nova->filhos[1] = d;
        nova->total = 1;
        cnt.mov++;
        t->raiz = nova;
    }
    return ok;
}

int b_remover(ArvoreB *t, int chave) {
    int ok = remover(t, t->raiz, chave);
    if (t->raiz->total == 0 && !t->raiz->folha) { /* altura diminui */
        NoB *velha = t->raiz;
        t->raiz = velha->filhos[0];
        free(velha);
    }
    return ok;
}

void b_destruir(ArvoreB *t) {
    liberar(t->raiz);
    free(t);
}
