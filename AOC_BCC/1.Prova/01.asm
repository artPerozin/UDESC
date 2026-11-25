.data
vet:    .word   5, 1, 3, 4, 1, 2, 4, 3

.text
        .globl  main

main:
    la      $s0,    vet
    li      $t0,    0
    li      $t1,    0
    li      $t2,    0
loop:
    beq     $t0,    8,      fim
    sll     $t3,    $t0,    2
    add     $t4,    $t3,    $s0
    lw      $t5,    0($t4)
    andi    $t6,    $t5,    1
    beq     $t6,    $zero,  par
    addi    $t0,    $t0,    1
    addi    $t2,    $t2,    1
    j       loop
par:
    addi    $t0,    $t0,    1
    addi    $t1,    $t1,    1
    j       loop
fim:
    li      $v0,    1
    move    $a0,    $t1
    syscall
    li      $v0,    1
    move    $a0,    $t2
    syscall
