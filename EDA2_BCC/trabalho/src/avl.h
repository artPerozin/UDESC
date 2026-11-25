#ifndef AVL_H
#define AVL_H

typedef struct NoAVL {
    int chave, altura;
    struct NoAVL *esq, *dir;
} NoAVL;

typedef struct { NoAVL *raiz; } ArvoreAVL;

ArvoreAVL *avl_criar(void);
int avl_inserir(ArvoreAVL *t, int chave); /* 1 se inseriu, 0 se duplicada */
int avl_remover(ArvoreAVL *t, int chave); /* 1 se removeu, 0 se ausente   */
void avl_destruir(ArvoreAVL *t);

#endif
