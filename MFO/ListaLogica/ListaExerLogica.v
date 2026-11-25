Require Export Coq.Lists.List.
Import ListNotations.

Theorem dist_not_exists : forall (X:Type) (P : X -> Prop),
  (forall x, P x) -> ~ (exists x, ~ P x).
Proof.
  intros X P H [x Hx].
  apply Hx. apply H.
Qed.

Theorem dist_exists_or : forall (X:Type) (P Q : X -> Prop),
  (exists x, P x \/ Q x) <-> (exists x, P x) \/ (exists x, Q x).
Proof.
  intros X P Q. split.
  - intros [x [HP | HQ]].
    + left. exists x. apply HP.
    + right. exists x. apply HQ.
  - intros [[x HP] | [x HQ]].
    + exists x. left. apply HP.
    + exists x. right. apply HQ.
Qed.

Theorem dist_exists_and : forall (X:Type) (P Q : X -> Prop),
  (exists x, P x /\ Q x) -> (exists x, P x) /\ (exists x, Q x).
Proof.
  intros X P Q [x [HP HQ]].
  split.
  - exists x. apply HP.
  - exists x. apply HQ.
Qed.

Fixpoint In {A : Type} (x : A) (l : list A) : Prop :=
  match l with
  | [] => False
  | x' :: l' => x' = x \/ In x l'
  end.

Lemma In_map :
  forall (A B : Type) (f : A -> B) (l : list A) (x : A),
    In x l ->
    In (f x) (map f l).
Proof.
  intros A B f l x. induction l as [|x' l' IH]; simpl.
  - intros [].
  - intros [H | H].
    + rewrite H. left. reflexivity.
    + right. apply IH. apply H.
Qed.

Lemma In_map_iff :
  forall (A B : Type) (f : A -> B) (l : list A) (y : B),
    In y (map f l) <->
    exists x, f x = y /\ In x l.
Proof.
  intros A B f l y. split.
  - induction l as [|x l' IH]; simpl.
    + intros [].
    + intros [H | H].
      * exists x. split.
        -- apply H.
        -- left. reflexivity.
      * destruct (IH H) as [x0 [H1 H2]].
        exists x0. split.
        -- apply H1.
        -- right. apply H2.
  - intros [x [H1 H2]].
    rewrite <- H1. apply In_map. apply H2.
Qed.

Lemma In_app_iff : forall A l l' (a:A),
  In a (l++l') <-> In a l \/ In a l'.
Proof.
  intros A l. induction l as [|b t IH]; intros l' a; simpl.
  - split.
    + intros H. right. apply H.
    + intros [[] | H]. apply H.
  - split.
    + intros [H | H].
      * left. left. apply H.
      * apply IH in H. destruct H as [H | H].
        -- left. right. apply H.
        -- right. apply H.
    + intros [[H | H] | H].
      * left. apply H.
      * right. apply IH. left. apply H.
      * right. apply IH. right. apply H.
Qed.

Theorem excluded_middle_irrefutable: forall (P:Prop),
  ~ ~ (P \/ ~ P).
Proof.
  intros P H.
  apply H. right. intros HP.
  apply H. left. apply HP.
Qed.

Theorem disj_impl : forall (P Q: Prop),
 (~P \/ Q) -> P -> Q.
Proof.
  intros P Q [HnP | HQ] HP.
  - exfalso. apply HnP. apply HP.
  - apply HQ.
Qed.

Theorem Peirce_double_negation: forall (P:Prop), (forall P Q: Prop,
  (((P->Q)->P)->P)) -> (~~ P -> P).
Proof.
  intros P peirce HnnP.
  apply (peirce P False).
  intros HnP. exfalso. apply HnnP. exact HnP.
Qed.

Theorem double_negation_excluded_middle : forall (P:Prop),
  (forall (P:Prop), (~~ P -> P)) -> (P \/ ~P).
Proof.
  intros P dne.
  apply dne. apply excluded_middle_irrefutable.
Qed.