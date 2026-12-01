-- ============================================================
-- SCIO Trainer · SQL 004: викладач може обнулити результати учня або видалити учня зі свого списку.
-- Supabase → SQL Editor → New query → вставити все → Run. Повторний запуск безпечний.
-- ============================================================

-- коли результати обнулено: пристрій учня бачить цю дату й очищає свої локальні дані
alter table public.profiles add column if not exists reset_at timestamptz;

-- Обнулити: видаляє весь прогрес учня (слова, відповіді, ігри, власні слова, результати тестів,
-- статуси тижнів, відмітки в теорії). Дати іспитів і акаунт учня лишаються.
create or replace function public.reset_student(sid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if not public.is_teacher_of(sid) then raise exception 'not your student'; end if;
  foreach t in array array['word_progress','review_log','game_sessions','custom_words','test_results','week_status','item_attempts','theory_marks'] loop
    if to_regclass('public.' || t) is not null then
      execute format('delete from public.%I where student_id = $1', t) using sid;
    end if;
  end loop;
  update public.profiles set reset_at = now() where id = sid;
end $$;

-- Видалити учня: обнуляє результати й прибирає учня з вашого списку.
-- Акаунт учня (email і пароль) лишається: його можна знову додати пізніше.
create or replace function public.remove_student(sid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_teacher_of(sid) then raise exception 'not your student'; end if;
  perform public.reset_student(sid);
  delete from public.teacher_students where teacher_id = auth.uid() and student_id = sid;
end $$;

revoke execute on function public.reset_student(uuid) from public, anon;
revoke execute on function public.remove_student(uuid) from public, anon;
grant execute on function public.reset_student(uuid) to authenticated;
grant execute on function public.remove_student(uuid) to authenticated;
