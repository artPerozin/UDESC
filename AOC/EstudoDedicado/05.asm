.data
vet:    .word   513231, 312, 1231324, 1321233, 1
.text
        .globl  main
main:
    li      $t0,    0                               #contador
    li      $t1,    0                               #somador
    la      $s0,    vet
loop:
    beq     $t0,    5,      fim
    sll     $t2,    $t0,    2
    add     $t3,    $s0,    $t2
    lw      $t4,    0($t3)
    add     $t1,    $t1,    $t4
    addi    $t0,    $t0,    1
    j       loop
fim:
    li      $v0,    1
    move    $a0,    $t1
    syscall