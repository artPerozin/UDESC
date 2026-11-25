.data
vet:    .word   1, 8, 5, 7, 9
.text
        .globl  main
main:
    la      $s0,    vet
    li      $t0,    4
loop:
    beq     $t0,    -1,     fim
    sll     $t1,    $t0,    2
    add     $t2,    $t1,    $s0
    lw      $t3,    0($t2)
    li      $v0,    1
    move    $a0,    $t3
    syscall
    sub     $t0,    $t0,    1
    j       loop
fim:

