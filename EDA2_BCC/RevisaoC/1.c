// Dado um vetor de números inteiros v de tamanho n e um número k, retorne verdadeiro
// se a soma de qualquer par de números em v for igual a k.
// Exemplo: dado v = [10,15,3,7] e k = 17, a saída deve ser true, pois 10 + 7 é 17

#include <stdio.h>

int main() {
    int n, k;

    printf("Digite o tamanho do vetor: ");
    scanf("%d", &n);
    
    int v[n];

    for (int i = 0; i < n; i++) {
        scanf("%d", &v[i]);
    }

    printf("Digite o valor de K: ");
    scanf("%d", &k);
    
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            if (v[i] + v[j] == k) {
                printf("True");
                return 1;
            }
        }
    }  
    
    printf("False");
    return 0;
}