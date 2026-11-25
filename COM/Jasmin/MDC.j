.class public MDC
.super java/lang/Object

.method public static mdc(II)I
    .limit stack 2
    .limit locals 2

loop:
    iload_1
    ifeq fim

    iload_0
    iload_1
    irem

    iload_1
    istore_0

    istore_1

    goto loop

fim:
    iload_0
    ireturn
.end method


.method public static main([Ljava/lang/String;)V
    .limit stack 3
    .limit locals 4

    new java/util/Scanner
    dup
    getstatic java/lang/System/in Ljava/io/InputStream;
    invokespecial java/util/Scanner/<init>(Ljava/io/InputStream;)V
    astore_1

    aload_1
    invokevirtual java/util/Scanner/nextInt()I
    istore_2

    aload_1
    invokevirtual java/util/Scanner/nextInt()I
    istore_3

    iload_2
    iload_3
    invokestatic MDC/mdc(II)I
    istore_2

    getstatic java/lang/System/out Ljava/io/PrintStream;
    iload_2
    invokevirtual java/io/PrintStream/println(I)V

    return
.end method