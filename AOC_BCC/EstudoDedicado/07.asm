.data
vet:    .word   1, 4, -6, 9, 6, -3, 4, 6
.text
        .globl  main
main:
    la      $s0,    vet                     #endereço base
    li      $t0,    0                       #contador
    li      $t1,    0                       #positivos
    li      $t2,    0                       #negativos
loop:
    beq     $t0,    8,      fim
    sll     $t3,    $t0,    2
    add     $t3,    $t3,    $s0
    lw      $t4,    0($t3)
    blt     $t4,    0,      negativo
    addi    $t0,    $t0,    1
    addi    $t1,    $t1,    1
    j       loop
negativo:
    addi    $t0,    $t0,    1
    addi    $t2,    $t2,    1
    j       loop
fim:
    li      $v0,    1
    move    $a0,    $t1
    syscall
    li      $v0,    1
    move    $a0,    $t2
    syscall