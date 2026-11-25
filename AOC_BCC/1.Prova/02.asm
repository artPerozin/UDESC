.text
    .globl  main

main:
    li      $v0,    5                   # syscall: ler inteiro
    syscall
    move    $a0,    $v0                 # número digitado
    blt     $a0,    $zero,  absolute
    move    $t0,    $a0
    j       print
absolute:
    sub     $t0,    $zero,  $a0         # 0 - (- $a0)

print:
    move    $a0,    $t0
    li      $v0,    1                   # syscall: imprimir inteiro
    syscall
    li      $v0,    10                  # sair
    syscall