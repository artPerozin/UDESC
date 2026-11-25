main:
    li      $v0,        5
    syscall
    move    $a0,        $v0
    li      $v0,        5
    syscall
    move    $a1,        $v0
    jal     multiplica              #retorna $v0
    move    $t0,        $v0         # salva resultado
    li      $v0,        1
    move    $a0,        $t0         # imprime resultado correto
    syscall
    li      $v0,        10
    syscall
multiplica:
    mul     $v0,        $a0,    $a1
    jr      $ra