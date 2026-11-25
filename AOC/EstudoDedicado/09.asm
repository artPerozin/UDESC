.text
    .globl  main
main:
    li      $v0,    5
    syscall
    move    $t0,    $v0
    blt     $t0,    $zero,  absolute
    move    $a0,    $t0
    li      $v0,    1
    syscall
    j       fim
absolute:
    sub     $a0,    $zero,  $t0
    li      $v0,    1
    syscall
fim: