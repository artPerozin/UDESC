#ifndef RUBRO_NEGRA_H
#define RUBRO_NEGRA_H

enum { VERMELHO = 0, PRETO = 1 };

typedef struct NoRN {
    int chave, cor;
    struct NoRN *esq, *dir, *pai;
} NoRN;

typedef struct {
    NoRN *raiz;
    NoRN *nil; /* sentinela preta compartilhada por todas as folhas */
} ArvoreRN;

ArvoreRN *rn_criar(void);
int rn_inserir(ArvoreRN *t, int chave); /* 1 se inseriu, 0 se duplicada */
int rn_remover(ArvoreRN *t, int chave); /* 1 se removeu, 0 se ausente   */
void rn_destruir(ArvoreRN *t);

#endif
