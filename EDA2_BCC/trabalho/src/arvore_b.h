#ifndef ARVORE_B_H
#define ARVORE_B_H

/* Ordem M (Bayer e McCreight): cada nó tem de M a 2M chaves (a raiz, de 1 a 2M). */
#define B_ORDEM_MAX 10

typedef struct NoB {
    int total, folha;
    int chaves[2 * B_ORDEM_MAX + 1];            /* +1: folga para o overflow antes da divisão */
    struct NoB *filhos[2 * B_ORDEM_MAX + 2];
} NoB;

typedef struct {
    NoB *raiz;
    int ordem;
} ArvoreB;

ArvoreB *b_criar(int ordem);
int b_inserir(ArvoreB *t, int chave); /* 1 se inseriu, 0 se duplicada */
int b_remover(ArvoreB *t, int chave); /* 1 se removeu, 0 se ausente   */
void b_destruir(ArvoreB *t);

#endif
