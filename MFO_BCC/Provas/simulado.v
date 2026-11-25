(* Primeira Prova de Métodos Formais 14/10/2026
   Nome: Arthur Perozin*)

(* Deve ser postado um unico arquivo, todas as declarações devem ser feitas nesse arquivo,
   não deve ser importado nenhum módulo adicional. *)
Require Import Coq.Arith.PeanoNat.
Require Import Coq.Lists.List.
Import ListNotations.

Fixpoint evenb (n:nat) : bool :=
  match n with
  | O        => true
  | S O      => false
  | S (S n') => evenb n'
  end.

(* Questão 1 - Prove que todo número natural multiplicado por 2 é par.*)

Search mult PeanoNat.Nat.odd.
Search plus PeanoNat.Nat.even.

Theorem evenb_2 : forall n:nat,
  evenb (2 * n) = true.
Proof.
  induction n as [| n' IH].
  - simpl. reflexivity.
  - rewrite Nat.mul_succ_r.
    rewrite (Nat.add_comm (2 * n') 2).
    simpl.
    exact IH.
Qed.

(* Questão 2 - Prove que se um número é par seu sucessor é impar.*)

Definition oddb (n:nat) : bool   :=   negb (evenb n).

Theorem even_S_odd : forall n,
  evenb n = oddb (S n).
Proof.
  induction n as [| n' IH].
  - reflexivity.
  - unfold oddb in *.
    simpl.
    rewrite IH.
    rewrite Bool.negb_involutive.
    reflexivity.
Qed.

(* Questão 3 - Prove que a função reverso é distributiva em relação a concatenação.*)

Search (_ ++ []).

Theorem rev_app_distr: forall X (l1 l2 : list X),
  rev (l1 ++ l2) = rev l2 ++ rev l1.
Proof.
  intros X l1 l2.
  induction l1 as [| x l1' IH].
  - simpl.
    symmetry.
    apply app_nil_r.
  - simpl.
    rewrite IH.
    symmetry.
    apply app_assoc.
Qed.

(* Questão 4 - Prove que se uma função f é involutiva aplicar a composição de f em
uma lista resulta na própria lista. *)

Definition compose {A B C} (g : B -> C) (f : A -> B) :=
  fun x : A => g (f x).

Notation "g (.) f" := (compose g f)
                     (at level 5, left associativity).

Definition involutive {A : Type} (f : A -> A) :=
  forall x: A, f (f x) = x.

Theorem involutive_f_map : forall (A : Type) (f : A -> A) (l:list A),
  involutive f -> map (f (.) f) l = l.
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