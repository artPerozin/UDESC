.text
    .globl  main
main:
    li      $v0,    5
    syscall
    move    $t0,    $v0
    andi    $t1,    $t0,    1
    beq     $t1,    $zero,  par
    li      $v0,    1
    li      $a0,    0
    syscall
    j       end
par:
    li      $v0,    1
    li      $a0,    1
    syscall
end:
    li      $v0,    10
    syscall