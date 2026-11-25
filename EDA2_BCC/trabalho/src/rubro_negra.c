#include <stdlib.h>
#include "rubro_negra.h"
#include "contador.h"

/* Pintar só custa quando a cor realmente muda (recoloração). */
static void pinta(NoRN *n, int cor) {
    if (n->cor != cor) {
        n->cor = cor;
        cnt.meta++;
    }
}

static void rot_esq(ArvoreRN *t, NoRN *x) {
    NoRN *y = x->dir;
    x->dir = y->esq;
    if (y->esq != t->nil) y->esq->pai = x;
    y->pai = x->pai;
    if (x->pai == t->nil) t->raiz = y;
    else if (x == x->pai->esq) x->pai->esq = y;
    else x->pai->dir = y;
    y->esq = x;
    x->pai = y;
    cnt.rot++;
}

static void rot_dir(ArvoreRN *t, NoRN *y) {
    NoRN *x = y->esq;
    y->esq = x->dir;
    if (x->dir != t->nil) x->dir->pai = y;
    x->pai = y->pai;
    if (y->pai == t->nil) t->raiz = x;
    else if (y == y->pai->dir) y->pai->dir = x;
    else y->pai->esq = x;
    x->dir = y;
    y->pai = x;
    cnt.rot++;
}

static void conserta_insercao(ArvoreRN *t, NoRN *z) {
    while (z->pai->cor == VERMELHO) {
        NoRN *avo = z->pai->pai;
        if (z->pai == avo->esq) {
            NoRN *tio = avo->dir;
            if (tio->cor == VERMELHO) {
                pinta(z->pai, PRETO);
                pinta(tio, PRETO);
                pinta(avo, VERMELHO);
                z = avo;
            } else {
                if (z == z->pai->dir) {
                    z = z->pai;
                    rot_esq(t, z);
                }
                pinta(z->pai, PRETO);
                pinta(z->pai->pai, VERMELHO);
                rot_dir(t, z->pai->pai);
            }
        } else {
            NoRN *tio = avo->esq;
            if (tio->cor == VERMELHO) {
                pinta(z->pai, PRETO);
                pinta(tio, PRETO);
                pinta(avo, VERMELHO);
                z = avo;
            } else {
                if (z == z->pai->esq) {
                    z = z->pai;
                    rot_dir(t, z);
                }
                pinta(z->pai, PRETO);
                pinta(z->pai->pai, VERMELHO);
                rot_esq(t, z->pai->pai);
            }
        }
    }
    pinta(t->raiz, PRETO);
}

static void transplanta(ArvoreRN *t, NoRN *u, NoRN *v) {
    if (u->pai == t->nil) t->raiz = v;
    else if (u == u->pai->esq) u->pai->esq = v;
    else u->pai->dir = v;
    v->pai = u->pai;
}

static NoRN *minimo(ArvoreRN *t, NoRN *n) {
    while (n->esq != t->nil) n = n->esq;
    return n;
}

static void conserta_remocao(ArvoreRN *t, NoRN *x) {
    while (x != t->raiz && x->cor == PRETO) {
        if (x == x->pai->esq) {
            NoRN *w = x->pai->dir;
            if (w->cor == VERMELHO) {
                pinta(w, PRETO);
                pinta(x->pai, VERMELHO);
                rot_esq(t, x->pai);
                w = x->pai->dir;
            }
            if (w->esq->cor == PRETO && w->dir->cor == PRETO) {
                pinta(w, VERMELHO);
                x = x->pai;
            } else {
                if (w->dir->cor == PRETO) {
                    pinta(w->esq, PRETO);
                    pinta(w, VERMELHO);
                    rot_dir(t, w);
                    w = x->pai->dir;
                }
                pinta(w, x->pai->cor);
                pinta(x->pai, PRETO);
                pinta(w->dir, PRETO);
                rot_esq(t, x->pai);
                x = t->raiz;
            }
        } else {
            NoRN *w = x->pai->esq;
            if (w->cor == VERMELHO) {
                pinta(w, PRETO);
                pinta(x->pai, VERMELHO);
                rot_dir(t, x->pai);
                w = x->pai->esq;
            }
            if (w->dir->cor == PRETO && w->esq->cor == PRETO) {
                pinta(w, VERMELHO);
                x = x->pai;
            } else {
                if (w->esq->cor == PRETO) {
                    pinta(w->dir, PRETO);
                    pinta(w, VERMELHO);
                    rot_esq(t, w);
                    w = x->pai->esq;
                }
                pinta(w, x->pai->cor);
                pinta(x->pai, PRETO);
                pinta(w->esq, PRETO);
                rot_dir(t, x->pai);
                x = t->raiz;
            }
        }
    }
    pinta(x, PRETO);
}

ArvoreRN *rn_criar(void) {
    ArvoreRN *t = malloc(sizeof *t);
    t->nil = calloc(1, sizeof(NoRN));
    t->nil->cor = PRETO;
    t->nil->esq = t->nil->dir = t->nil->pai = t->nil;
    t->raiz = t->nil;
    return t;
}

int rn_inserir(ArvoreRN *t, int chave) {
    NoRN *pai = t->nil, *n = t->raiz;
    while (n != t->nil) {
        pai = n;
        cnt.comp++;
        if (chave < n->chave) n = n->esq;
        else if (chave > n->chave) n = n->dir;
        else return 0;
    }
    NoRN *z = malloc(sizeof *z);
    z->chave = chave;
    z->cor = VERMELHO;
    z->esq = z->dir = t->nil;
    z->pai = pai;
    if (pai == t->nil) t->raiz = z;
    else if (chave < pai->chave) pai->esq = z;
    else pai->dir = z;
    conserta_insercao(t, z);
    return 1;
}

int rn_remover(ArvoreRN *t, int chave) {
    NoRN *z = t->raiz;
    while (z != t->nil) {
        cnt.comp++;
        if (chave < z->chave) z = z->esq;
        else if (chave > z->chave) z = z->dir;
        else break;
    }
    if (z == t->nil) return 0;

    NoRN *y = z, *x;
    int cor_original = y->cor;
    if (z->esq == t->nil) {
        x = z->dir;
        transplanta(t, z, z->dir);
    } else if (z->dir == t->nil) {
        x = z->esq;
        transplanta(t, z, z->esq);
    } else {
        y = minimo(t, z->dir);
        cor_original = y->cor;
        x = y->dir;
        if (y->pai == z) {
            x->pai = y;
        } else {
            transplanta(t, y, y->dir);
            y->dir = z->dir;
            y->dir->pai = y;
        }
        transplanta(t, z, y);
        y->esq = z->esq;
        y->esq->pai = y;
        pinta(y, z->cor);
    }
    free(z);
    if (cor_original == PRETO) conserta_remocao(t, x);
    return 1;
}

static void liberar(ArvoreRN *t, NoRN *n) {
    if (n == t->nil) return;
    liberar(t, n->esq);
    liberar(t, n->dir);
    free(n);
}

void rn_destruir(ArvoreRN *t) {
    liberar(t, t->raiz);
    free(t->nil);
    free(t);
}
