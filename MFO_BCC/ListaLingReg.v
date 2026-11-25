

Require Export Coq.Init.Logic.
Require Export Coq.Bool.Bool.
Require Export Coq.Lists.List.
Import ListNotations.

Inductive reg_exp (T : Type) : Type :=
  | EmptySet
  | EmptyStr
  | Char (t : T)
  | App (r1 r2 : reg_exp T)
  | Union (r1 r2 : reg_exp T)
  | Star (r : reg_exp T).

Arguments EmptySet {T}.
Arguments EmptyStr {T}.
Arguments Char {T} _.
Arguments App {T} _ _.
Arguments Union {T} _ _.
Arguments Star {T} _.

Reserved Notation "s =~ re" (at level 80).

Inductive exp_match {T} : list T -> reg_exp T -> Prop :=
  | MEmpty : [] =~ EmptyStr
  | MChar x : [x] =~ (Char x)
  | MApp s1 re1 s2 re2
             (H1 : s1 =~ re1)
             (H2 : s2 =~ re2)
           : (s1 ++ s2) =~ (App re1 re2)
  | MUnionL s1 re1 re2
                (H1 : s1 =~ re1)
              : s1 =~ (Union re1 re2)
  | MUnionR re1 s2 re2
                (H2 : s2 =~ re2)
              : s2 =~ (Union re1 re2)
  | MStar0 re : [] =~ (Star re)
  | MStarApp s1 s2 re
                 (H1 : s1 =~ re)
                 (H2 : s2 =~ (Star re))
               : (s1 ++ s2) =~ (Star re)

  where "s =~ re" := (exp_match s re).

Fixpoint reg_exp_of_list {T} (l : list T) :=
  match l with
  | [] => EmptyStr
  | x :: l' => App (Char x) (reg_exp_of_list l')
  end.

Lemma reg_exp_of_list_spec : forall T (s1 s2 : list T),
  s1 =~ reg_exp_of_list s2 <-> s1 = s2.
Proof.
  intros T s1 s2. split.
  -
    generalize dependent s1.
    induction s2 as [| x t IH]; intros s1 H.
    +
      simpl in H. inversion H. reflexivity.
    +
      simpl in H. inversion H as [| | sa re1 sb re2 Ha Hb | | | |]. subst.
      inversion Ha. subst.
      apply IH in Hb. subst.
      reflexivity.
  -
    intros H. subst s1.
    induction s2 as [| x t IH]; simpl.
    + apply MEmpty.
    + apply (MApp [x] _ t).
      * apply MChar.
      * apply IH.
Qed.

Fixpoint re_not_empty {T : Type} (re : @reg_exp T) : bool :=
  match re with
    | EmptySet => false
    | EmptyStr => true
    | Char _ => true
    | App re1 re2 => andb (re_not_empty re1) (re_not_empty re2)
    | Union re1 re2 => orb (re_not_empty re1) (re_not_empty re2)
    | Star re1 => true
end.

Lemma re_not_empty_correct : forall T (re : @reg_exp T),
  (exists s, s =~ re) <-> re_not_empty re = true.
Proof.
  intros T re. split.
  -
    intros [s H].
    induction H as [| x | s1 re1 s2 re2 H1 IH1 H2 IH2 | s1 re1 re2 H1 IH1
                   | re1 s2 re2 H2 IH2 | re0 | s1 s2 re0 H1 IH1 H2 IH2];
      simpl.
    +  reflexivity.
    +  reflexivity.
    +  rewrite IH1, IH2. reflexivity.
    +  rewrite IH1. reflexivity.
    +  rewrite IH2. destruct (re_not_empty re1); reflexivity.
    +  reflexivity.
    +  reflexivity.
  -
    induction re as [| | t | re1 IH1 re2 IH2 | re1 IH1 re2 IH2 | re1 IH1];
      simpl; intros H.
    +  discriminate H.
    +  exists []. apply MEmpty.
    +  exists [t]. apply MChar.
    +
      apply andb_true_iff in H. destruct H as [H1 H2].
      destruct (IH1 H1) as [s1 Hs1].
      destruct (IH2 H2) as [s2 Hs2].
      exists (s1 ++ s2). apply MApp; assumption.
    +
      apply orb_true_iff in H. destruct H as [H1 | H2].
      * destruct (IH1 H1) as [s1 Hs1]. exists s1. apply MUnionL. exact Hs1.
      * destruct (IH2 H2) as [s2 Hs2]. exists s2. apply MUnionR. exact Hs2.
    +  exists []. apply MStar0.
Qed.

Fixpoint pumping_constant {T} (re : reg_exp T) : nat :=
  match re with
  | EmptySet => 1
  | EmptyStr => 1
  | Char _ => 2
  | App re1 re2 =>
      pumping_constant re1 + pumping_constant re2
  | Union re1 re2 =>
      pumping_constant re1 + pumping_constant re2
  | Star r => pumping_constant r
  end.

Fixpoint napp {T} (n : nat) (l : list T) : list T :=
  match n with
  | 0 => []
  | S n' => l ++ napp n' l
  end.

Lemma lp_O_le : forall n, 0 <= n.
Proof. induction n as [| n IH]. - apply le_n. - apply le_S. exact IH. Qed.

Lemma lp_le_trans : forall m n o, m <= n -> n <= o -> m <= o.
Proof.
  intros m n o Hmn Hno. induction Hno as [| o Hno IH].
  - exact Hmn.
  - apply le_S. exact IH.
Qed.

Lemma lp_n_S : forall n m, n <= m -> S n <= S m.
Proof.
  intros n m H. induction H as [| m H IH].
  - apply le_n.
  - apply le_S. exact IH.
Qed.

Lemma lp_S_n : forall n m, S n <= S m -> n <= m.
Proof.
  intros n m H. inversion H as [| m' H1 Heq].
  - apply le_n.
  - apply lp_le_trans with (S n).
    + apply le_S. apply le_n.
    + exact H1.
Qed.

Lemma lp_le_plus_l : forall a b, a <= a + b.
Proof.
  intros a b. induction a as [| a IH].
  - apply lp_O_le.
  - simpl. apply lp_n_S. exact IH.
Qed.

Lemma lp_le_plus_r : forall a b, b <= a + b.
Proof.
  intros a b. induction a as [| a IH].
  - apply le_n.
  - simpl. apply le_S. exact IH.
Qed.

Lemma lp_plus_le : forall n1 n2 m, n1 + n2 <= m -> n1 <= m /\ n2 <= m.
Proof.
  intros n1 n2 m H. split.
  - apply lp_le_trans with ((n1 + n2)%nat). + apply lp_le_plus_l. + exact H.
  - apply lp_le_trans with ((n1 + n2)%nat). + apply lp_le_plus_r. + exact H.
Qed.

Lemma lp_add_le_cases : forall n m p q,
  n + m <= p + q -> n <= p \/ m <= q.
Proof.
  induction n as [| n IH]; intros m p q H.
  - left. apply lp_O_le.
  - destruct p as [| p].
    + right. simpl in H.
      apply lp_le_trans with ((S n + m)%nat).
      * apply lp_le_plus_r.
      * exact H.
    + simpl in H. apply lp_S_n in H.
      destruct (IH m p q H) as [H1 | H1].
      * left. apply lp_n_S. exact H1.
      * right. exact H1.
Qed.

Lemma pumping_constant_ge_1 : forall T (re : reg_exp T),
  pumping_constant re >= 1.
Proof.
  intros T re. induction re as [| | t | re1 IH1 re2 IH2 | re1 IH1 re2 IH2 | re1 IH1]; simpl.
  - apply le_n.
  - apply le_n.
  - apply le_S. apply le_n.
  - apply lp_le_trans with (pumping_constant re1). + exact IH1. + apply lp_le_plus_l.
  - apply lp_le_trans with (pumping_constant re1). + exact IH1. + apply lp_le_plus_l.
  - exact IH1.
Qed.

Lemma napp_plus : forall T (n m : nat) (l : list T),
  napp (n + m) l = napp n l ++ napp m l.
Proof.
  intros T n m l. induction n as [| n IH].
  - reflexivity.
  - simpl. rewrite IH. rewrite app_assoc. reflexivity.
Qed.

Lemma napp_star : forall T m s1 s2 (re : reg_exp T),
  s1 =~ re -> s2 =~ Star re ->
  napp m s1 ++ s2 =~ Star re.
Proof.
  intros T m s1 s2 re H1 H2. induction m as [| m IH].
  - simpl. exact H2.
  - simpl. rewrite <- app_assoc. apply MStarApp.
    + exact H1.
    + exact IH.
Qed.

Lemma weak_pumping : forall T (re : reg_exp T) s,
  s =~ re ->
  pumping_constant re <= length s ->
  exists s1 s2 s3,
    s = s1 ++ s2 ++ s3 /\
    s2 <> [] /\
    forall m, s1 ++ napp m s2 ++ s3 =~ re.
Proof.
  intros T re s Hmatch.
  induction Hmatch
    as [ | x | s1 re1 s2 re2 Hmatch1 IH1 Hmatch2 IH2
       | s1 re1 re2 Hmatch IH | re1 s2 re2 Hmatch IH
       | re | s1 s2 re Hmatch1 IH1 Hmatch2 IH2 ].
  -
    simpl. intros contra. inversion contra.
  -
    simpl. intros contra. apply lp_S_n in contra. inversion contra.
  -
    simpl. intros H. rewrite app_length in H.
    destruct (lp_add_le_cases _ _ _ _ H) as [H1 | H1].
    +
      destruct (IH1 H1) as [s3 [s4 [s5 [Hs [Hne Hp]]]]].
      exists s3, s4, (s5 ++ s2). split.
      * rewrite Hs. rewrite <- !app_assoc. reflexivity.
      * split.
        -- exact Hne.
        -- intros m. rewrite !app_assoc. apply MApp.
           ++ rewrite <- app_assoc. apply Hp.
           ++ exact Hmatch2.
    +
      destruct (IH2 H1) as [s3 [s4 [s5 [Hs [Hne Hp]]]]].
      exists (s1 ++ s3), s4, s5. split.
      * rewrite Hs. rewrite <- !app_assoc. reflexivity.
      * split.
        -- exact Hne.
        -- intros m. rewrite <- app_assoc. apply MApp.
           ++ exact Hmatch1.
           ++ apply Hp.
  -
    simpl. intros H. apply lp_plus_le in H. destruct H as [H _].
    destruct (IH H) as [s3 [s4 [s5 [Hs [Hne Hp]]]]].
    exists s3, s4, s5. split. { exact Hs. } split. { exact Hne. }
    intros m. apply MUnionL. apply Hp.
  -
    simpl. intros H. apply lp_plus_le in H. destruct H as [_ H].
    destruct (IH H) as [s3 [s4 [s5 [Hs [Hne Hp]]]]].
    exists s3, s4, s5. split. { exact Hs. } split. { exact Hne. }
    intros m. apply MUnionR. apply Hp.
  -
    simpl. intros H.
    assert (C : 1 <= 0).
    { apply lp_le_trans with (pumping_constant re).
      - apply pumping_constant_ge_1.
      - exact H. }
    inversion C.
  -
    intros H. destruct s1 as [| x s1'].
    +
      simpl in *. apply IH2. exact H.
    +
      exists [], (x :: s1'), s2. split.
      * reflexivity.
      * split.
        -- intros C. discriminate C.
        -- intros m. simpl. apply napp_star.
           ++ exact Hmatch1.
           ++ exact Hmatch2.
Qed.

