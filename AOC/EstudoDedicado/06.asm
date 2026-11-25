.data
vet:    .word   3, 2, 4, 9, 6, 5
.text
        .globl  main
main:
    li      $t0,    0
    la      $s0,    vet
    sll     $t1,    $t0,    2
    add     $t2,    $t1,    $s0
    lw      $t3,    0($t2)
loop:
    beq     $t0,    7,      fim
    sll     $t1,    $t0,    2
    add     $t2,    $t1,    $s0
    lw      $t4,    0($t2)
    blt     $t4,    $t3,    skip
    move    $t3,    $t4
    j       skip
skip:
    addi    $t0,    $t0,    1
    j       loop
fim:
    li      $v0,    1
    move    $a0,    $t3
    syscall
