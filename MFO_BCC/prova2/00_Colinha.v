(* ============================================================
   COLINHA - METODOS FORMAIS (PROVA 2)
   ============================================================

   TATICAS: QUANDO USAR CADA UMA
   ------------------------------------------------------------
   Objetivo comeca com forall ou ->         -> intros
   Prova depende de lista/natural qualquer  -> induction x as [...]
   IH precisa valer para qualquer n         -> generalize dependent n
                                               (antes da inducao)
   Calculo trava numa variavel              -> destruct x as [...]
   Da para calcular algo                    -> simpl / simpl in H / simpl in *
   Objetivo e a = a                         -> reflexivity
   S a = S b  (reduzir para a = b)          -> f_equal
   Hipotese com construtores DIFERENTES     -> discriminate H
     (ex: None = Some x, O = S n)
   Hipotese com construtores IGUAIS         -> inversion H  (ou injection H)
     (ex: Some a = Some b  ==>  a = b)
   Substituir variaveis por igualdades      -> subst
   Hipotese igual ao objetivo               -> apply H
   H : A -> B  e objetivo B                 -> apply H  (objetivo vira A)
   Prop indutiva (myle n m, s =~ re)        -> inversion H  ou  induction H
   Objetivo  A /\ B  ou  A <-> B            -> split
   Objetivo  A \/ B                         -> left  /  right
   Hipotese  A \/ B                         -> destruct H as [H1 | H2]
   Hipotese  A /\ B                         -> destruct H as [H1 H2]
   Reescrever com igualdade H : a = b       -> rewrite H  /  rewrite <- H
   Provar um fato intermediario             -> assert (Hx : ...). { ... }
   Escolher argumentos do apply             -> apply T with (x := ...)
   Mesma tatica em todos os subobjetivos    -> tatica1; tatica2

   PADROES DE NOMES
   ------------------------------------------------------------
   lista:   induction l as [| h t IHl]     (l = [] ou h :: t)
   natural: induction n as [| n' IHn]      (n = O  ou S n')
   destruct nao gera hipotese de inducao:  destruct n as [| n']

   BULLETS
   ------------------------------------------------------------
   -  primeiro nivel,  +  segundo,  *  terceiro.  { ... } tambem serve.

   TRAVOU?
   ------------------------------------------------------------
   Print f.      mostra a definicao (o simpl so segue ela)
   Search le.    lista teoremas sobre <=

   Uteis sobre <= :
     le_pred : n <= m -> pred n <= pred m
     le_S_n  : S n <= S m -> n <= m
     le_0_n  : 0 <= n
     le_n_S  : n <= m -> S n <= S m

   ORDEM TIPICA
   ------------------------------------------------------------
   intros -> induction/destruct -> simpl -> reflexivity/discriminate/apply

   Exercicios resolvidos: Prova2_1.v, Prova2_1_1.v, Prova2_2_1.v
   ============================================================ *)
