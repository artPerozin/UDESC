.data
array:      .word 34, 7, 23, 32, 5, 62, 78, 1, 55, 19   # vetor
size:       .word 10                                    # tamanho

msg_orig:   .asciiz "Array original:\n"
msg_sorted: .asciiz "\nArray ordenado:\n"
space:      .asciiz " "
newline:    .asciiz "\n"

.text
.globl main

main:
    li   $v0, 4              # print string
    la   $a0, msg_orig
    syscall

    la   $a0, array          # imprime vetor original
    lw   $a1, size
    jal  print_array

    la   $a0, array          # quicksort(array, 0, size-1)
    li   $a1, 0
    lw   $t0, size
    addi $a2, $t0, -1
    jal  quicksort

    li   $v0, 4              # print mensagem final
    la   $a0, msg_sorted
    syscall

    la   $a0, array          # imprime vetor ordenado
    lw   $a1, size
    jal  print_array

    li   $v0, 10             # encerra
    syscall


# print_array(base, n)
print_array:
    addi $sp, $sp, -12       # salva contexto
    sw   $ra, 8($sp)
    sw   $s0, 4($sp)
    sw   $s1, 0($sp)

    move $s0, $a0            # base
    move $s1, $a1            # tamanho
    li   $t0, 0              # i = 0

print_loop:
    bge  $t0, $s1, done      # fim do vetor

    sll  $t1, $t0, 2         # offset = i*4
    add  $t2, $s0, $t1
    lw   $a0, 0($t2)         # array[i]

    li   $v0, 1              # print int
    syscall

    li   $v0, 4              # print espaço
    la   $a0, space
    syscall

    addi $t0, $t0, 1         # i++
    j    print_loop

done:
    li   $v0, 4
    la   $a0, newline        # quebra de linha
    syscall

    lw   $s1, 0($sp)         # restaura
    lw   $s0, 4($sp)
    lw   $ra, 8($sp)
    addi $sp, $sp, 12
    jr   $ra


# quicksort(base, left, right)
quicksort:
    addi $sp, $sp, -24       # salva contexto
    sw   $ra, 20($sp)
    sw   $s0, 16($sp)
    sw   $s1, 12($sp)
    sw   $s2, 8($sp)
    sw   $s3, 4($sp)
    sw   $s4, 0($sp)

    move $s0, $a0            # base
    move $s1, $a1            # left
    move $s2, $a2            # right

    bge  $s1, $s2, ret       # caso base

    move $a0, $s0            # partition
    move $a1, $s1
    move $a2, $s2
    jal  partition
    move $s3, $v0            # índice pivô

    move $a0, $s0            # esquerda
    move $a1, $s1
    addi $a2, $s3, -1
    jal  quicksort

    move $a0, $s0            # direita
    addi $a1, $s3, 1
    move $a2, $s2
    jal  quicksort

ret:
    lw   $s4, 0($sp)         # restaura
    lw   $s3, 4($sp)
    lw   $s2, 8($sp)
    lw   $s1, 12($sp)
    lw   $s0, 16($sp)
    lw   $ra, 20($sp)
    addi $sp, $sp, 24
    jr   $ra


# partition(base, left, right)
partition:
    addi $sp, $sp, -28       # salva contexto
    sw   $ra, 24($sp)
    sw   $s0, 20($sp)
    sw   $s1, 16($sp)
    sw   $s2, 12($sp)
    sw   $s3, 8($sp)
    sw   $s4, 4($sp)
    sw   $s5, 0($sp)

    move $s0, $a0            # base
    move $s1, $a1            # left
    move $s2, $a2            # right

    sll  $t0, $s2, 2
    add  $t1, $s0, $t0
    lw   $s3, 0($t1)         # pivot = array[right]

    addi $s4, $s1, -1        # i = left-1
    move $s5, $s1            # j = left

loop:
    bge  $s5, $s2, after     # j < right

    sll  $t2, $s5, 2
    add  $t3, $s0, $t2
    lw   $t4, 0($t3)         # array[j]

    bge  $t4, $s3, if_part   # (DECRESCENTE) >= pivot
    j    next

if_part:
    addi $s4, $s4, 1         # i++
    move $a0, $s0
    move $a1, $s4
    move $a2, $s5
    jal  swap                # troca

next:
    addi $s5, $s5, 1         # j++
    j    loop

after:
    addi $t5, $s4, 1         # posição pivô
    move $a0, $s0
    move $a1, $t5
    move $a2, $s2
    jal  swap

    addi $v0, $s4, 1         # retorna pivô

    lw   $s5, 0($sp)         # restaura
    lw   $s4, 4($sp)
    lw   $s3, 8($sp)
    lw   $s2, 12($sp)
    lw   $s1, 16($sp)
    lw   $s0, 20($sp)
    lw   $ra, 24($sp)
    addi $sp, $sp, 28
    jr   $ra


# swap(base, i, j)
swap:
    addi $sp, $sp, -16       # salva contexto
    sw   $ra, 12($sp)
    sw   $s0, 8($sp)
    sw   $s1, 4($sp)
    sw   $s2, 0($sp)

    move $s0, $a0            # base
    move $s1, $a1            # i
    move $s2, $a2            # j

    sll  $t0, $s1, 2
    add  $t1, $s0, $t0       # &array[i]

    sll  $t2, $s2, 2
    add  $t3, $s0, $t2       # &array[j]

    lw   $t4, 0($t1)         # valor i
    lw   $t5, 0($t3)         # valor j

    sw   $t5, 0($t1)         # troca
    sw   $t4, 0($t3)

    lw   $s2, 0($sp)         # restaura
    lw   $s1, 4($sp)
    lw   $s0, 8($sp)
    lw   $ra, 12($sp)
    addi $sp, $sp, 16
    jr   $ra