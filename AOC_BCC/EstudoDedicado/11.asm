.data
vet:    .word   1, 3, 4, 2, 5, 6, 7, 6, 4, 3
.text
        .globl  main

main:
    la      $s0,    vet
    li      $t0,    0                           # índice
    li      $t1,    0                           # soma
loop:
    beq     $t0,    10,     fim
    sll     $t2,    $t0,    2
    add     $t2,    $t2,    $s0
    lw      $t3,    0($t2)
    andi    $t4,    $t3,    1
    bne     $t4,    $zero,  skip                # se ímpar, pula
    add     $t1,    $t1,    $t3                 # soma apenas pares
skip:
    addi    $t0,    $t0,    1
    j       loop
fim:
    li      $v0,    1
    move    $a0,    $t1
    syscall