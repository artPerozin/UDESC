#include <stdlib.h>
#include "avl.h"
#include "contador.h"

static int altura(NoAVL *n) { return n ? n->altura : 0; }

/* Recalcula a altura; só conta como esforço se o valor armazenado mudou. */
static void atualiza(NoAVL *n) {
    int a = altura(n->esq), b = altura(n->dir);
    int h = 1 + (a > b ? a : b);
    if (h != n->altura) {
        n->altura = h;
        cnt.meta++;
    }
}

static NoAVL *rot_dir(NoAVL *y) {
    NoAVL *x = y->esq;
    y->esq = x->dir;
    x->dir = y;
    cnt.rot++;
    atualiza(y);
    atualiza(x);
    return x;
}

static NoAVL *rot_esq(NoAVL *x) {
    NoAVL *y = x->dir;
    x->dir = y->esq;
    y->esq = x;
    cnt.rot++;
    atualiza(x);
    atualiza(y);
    return y;
}

static NoAVL *balancear(NoAVL *n) {
    atualiza(n);
    int fb = altura(n->esq) - altura(n->dir);
    if (fb > 1) {
        if (altura(n->esq->esq) < altura(n->esq->dir))
            n->esq = rot_esq(n->esq);
        return rot_dir(n);
    }
    if (fb < -1) {
        if (altura(n->dir->dir) < altura(n->dir->esq))
            n->dir = rot_dir(n->dir);
        return rot_esq(n);
    }
    return n;
}

static NoAVL *inserir(NoAVL *n, int chave, int *ok) {
    if (!n) {
        NoAVL *novo = malloc(sizeof *novo);
        novo->chave = chave;
        novo->altura = 1;
        novo->esq = novo->dir = NULL;
        *ok = 1;
        return novo;
    }
    cnt.comp++;
    if (chave < n->chave)
        n->esq = inserir(n->esq, chave, ok);
    else if (chave > n->chave)
        n->dir = inserir(n->dir, chave, ok);
    else
        return n;
    return balancear(n);
}

/* Remove o menor nó da subárvore; guarda sua chave em *min. */
static NoAVL *remover_min(NoAVL *n, int *min) {
    if (!n->esq) {
        NoAVL *dir = n->dir;
        *min = n->chave;
        free(n);
        return dir;
    }
    n->esq = remover_min(n->esq, min);
    return balancear(n);
}

static NoAVL *remover(NoAVL *n, int chave, int *ok) {
    if (!n) return NULL;
    cnt.comp++;
    if (chave < n->chave)
        n->esq = remover(n->esq, chave, ok);
    else if (chave > n->chave)
        n->dir = remover(n->dir, chave, ok);
    else {
        *ok = 1;
        if (!n->esq || !n->dir) {
            NoAVL *filho = n->esq ? n->esq : n->dir;
            free(n);
            return filho;
        }
        int suc;
        n->dir = remover_min(n->dir, &suc);
        n->chave = suc;
    }
    return balancear(n);
}

static void liberar(NoAVL *n) {
    if (!n) return;
    liberar(n->esq);
    liberar(n->dir);
    free(n);
}

ArvoreAVL *avl_criar(void) { return calloc(1, sizeof(ArvoreAVL)); }

int avl_inserir(ArvoreAVL *t, int chave) {
    int ok = 0;
    t->raiz = inserir(t->raiz, chave, &ok);
    return ok;
}

int avl_remover(ArvoreAVL *t, int chave) {
    int ok = 0;
    t->raiz = remover(t->raiz, chave, &ok);
    return ok;
}

void avl_destruir(ArvoreAVL *t) {
    liberar(t->raiz);
    free(t);
}
