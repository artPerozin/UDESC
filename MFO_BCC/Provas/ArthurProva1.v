(* Primeira Prova de Métodos Formais: Arthur Perozin *)

  (* Todas as declarações devem ser feitas nesse arquivo,
     não deve ser importado nenhum módulo adicional. *)

  Require Import Coq.Lists.List.
  Import ListNotations.

  Definition andb (b:bool) (c:bool) : bool :=
  match b with
   |true => c
   |false => false
  end.

  Definition orb (b:bool) (c:bool) : bool :=
  match b with
   |true => true
   |false => c
  end.

  (* Questão 1: Prove o teorema andb_eq_orb. *)
  Theorem andb_eq_orb :
    forall b c : bool, (andb b c = orb b c) -> b = c.
  Proof.
    intros b c H.
    destruct b.
    - simpl in H.
      destruct c.
      + reflexivity.
      + simpl in H.
        discriminate H.
    - simpl in H.
      destruct c.
      + simpl in H.
        discriminate H.
      + reflexivity.
  Qed.

  (* Questão 2: Prove o teorema mult_2_n_plus. *)
  Theorem mult_2_n_plus : forall (n : nat),
    n + n = 2 * n.
  Proof.
    induction n as [| n' IH].
    - reflexivity.
    - simpl.
      rewrite <- IH.
      reflexivity.
  Qed.

  (* Questão 3: Prove o teorema involutive_f_map. *)

  Definition compose {A B C} (g : B -> C) (f : A -> B) :=
    fun x : A => g (f x).

  Notation "g (.) f" := (compose g f)
                       (at level 5, left associativity).

  Theorem involutive_f_map : forall (A : Type) (f : A -> A) (l:list A),
    (forall x : A, f (f x) = x) -> map f (.) f l = l.
  Proof.
    intros A f l H.
    unfold compose.
    induction l as [| x l' IH].
    - reflexivity.
    - simpl.
      rewrite H.
      rewrite IH.
      reflexivity.
  Qed.

  (* Questão 4: Prove o teorema nth_error_always_none. *)

  Theorem nth_error_always_none: forall (l : list nat),
    (forall i, nth_error l i = None) ->
    l = [].
  Proof.
    intros l H.
    destruct l as [| x l'].
    - reflexivity.
    - specialize (H 0).
      simpl in H.
      discriminate H.
  Qed.