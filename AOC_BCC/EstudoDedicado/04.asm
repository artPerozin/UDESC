.text
    .globl  main
main:
    li      $t0,    1
    li      $v0,    5
    syscall
    move    $t1,    $v0
loop:
    bgt     $t0,    $t1,    fim
    move    $a0,    $t0
    li      $v0,    1
    syscall
    addi    $t0,    $t0,    1
    j       loop
fim:

