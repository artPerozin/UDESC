#ifndef CONTADOR_H
#define CONTADOR_H

/*
 * Contadores de esforço computacional. Cada estrutura incrementa os
 * contadores durante as operações; o experimento zera e lê os valores.
 *
 *   comp : comparações de chaves (uma por nó visitado nas árvores binárias;
 *          uma por chave examinada dentro de um nó da árvore B)
 *   rot  : rotações (AVL e rubro-negra)
 *   meta : alterações de metadados de balanceamento: recolorações (rubro-negra)
 *          e atualizações de altura (AVL)
 *   mov  : chaves deslocadas/copiadas dentro de nós da árvore B (inserção em
 *          vetor, divisão, fusão, empréstimo)
 *
 * _Thread_local permite executar várias amostras em paralelo sem interferência.
 */
typedef struct {
    unsigned long long comp, rot, meta, mov;
} Contadores;

extern _Thread_local Contadores cnt;

static inline void cnt_zera(void) { cnt = (Contadores){0, 0, 0, 0}; }
static inline unsigned long long cnt_total(void) { return cnt.comp + cnt.rot + cnt.meta + cnt.mov; }

#endif
