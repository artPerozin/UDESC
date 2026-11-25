.text
    .globl  main

main:
    li      $v0,    5
    syscall
    move    $t1,    $v0
    li      $t2,    2
    mul     $t0,    $t1,    $t2
    li      $v0,    1
    move    $a0,    $t0
    syscall

