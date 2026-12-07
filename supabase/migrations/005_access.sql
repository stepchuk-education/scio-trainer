-- ============================================================
-- SCIO Trainer · 005: доступ лише для схвалених учнів
-- Вставте весь файл у Supabase → SQL Editor → Run. Можна запускати повторно.
--
-- Новий акаунт отримує статус «pending» (на розгляді): учень заповнює анкету й бачить
-- екран «чекаємо підтвердження». Викладач бачить заявку в кабінеті й приймає або відхиляє її.
-- ============================================================

-- 1. Статус профілю
alter table public.profiles add column if not exists status text not null default 'pending';
alter table public.profiles drop constraint if exists profiles_status_check;
alter table public.profiles add constraint profiles_status_check check (status in ('pending', 'active', 'blocked'));

-- уже наявні викладачі та учні, які вже прив'язані до викладача, лишаються з доступом
update public.profiles set status = 'active'
where status = 'pending' and (role = 'teacher' or id in (select student_id from public.teacher_students));

-- 2. Учень може змінювати у своєму профілі ЛИШЕ ім'я (не роль і не статус)
revoke update on public.profiles from authenticated;
grant update (name) on public.profiles to authenticated;

-- 3. Чи має поточний користувач доступ
create or replace function public.is_active() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and status = 'active')
$$;
grant execute on function public.is_active() to authenticated;

-- Дані навчання може записувати лише схвалений учень.
-- (Налаштування, анкету й попередні результати — student_settings, test_results — можна й до схвалення:
--  анкету заповнюють одразу після реєстрації.)
do $$
declare t text;
begin
  foreach t in array array['word_progress','review_log','game_sessions','custom_words','week_status','item_attempts','theory_marks'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists "student own" on public.%I', t);
      execute format('create policy "student own" on public.%I for all using (student_id = auth.uid()) with check (student_id = auth.uid() and public.is_active())', t);
    end if;
  end loop;
end $$;

-- 4. Заявки для викладача
create or replace function public.pending_students()
returns table (id uuid, name text, email text, created_at timestamptz, status text)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, u.email::text, p.created_at, p.status
  from profiles p join auth.users u on u.id = p.id
  where public.is_teacher() and p.role = 'student' and p.status in ('pending', 'blocked')
  order by p.created_at desc
$$;

create or replace function public.approve_student(sid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_teacher() then raise exception 'only teachers can approve students'; end if;
  update profiles set status = 'active' where id = sid and role = 'student';
  insert into teacher_students (teacher_id, student_id) values (auth.uid(), sid) on conflict do nothing;
end $$;

create or replace function public.block_student(sid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_teacher() then raise exception 'only teachers can block students'; end if;
  update profiles set status = 'blocked' where id = sid and role = 'student';
  delete from teacher_students where student_id = sid;
end $$;

-- «Додати учня за email» теж відкриває доступ
create or replace function public.link_student(student_email text) returns void
language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  if not public.is_teacher() then raise exception 'only teachers can add students'; end if;
  select id into sid from auth.users where lower(email) = lower(trim(student_email));
  if sid is null then raise exception 'user not found'; end if;
  insert into teacher_students (teacher_id, student_id) values (auth.uid(), sid) on conflict do nothing;
  update profiles set status = 'active' where id = sid and role = 'student';
end $$;

revoke execute on function public.pending_students() from public, anon;
revoke execute on function public.approve_student(uuid) from public, anon;
revoke execute on function public.block_student(uuid) from public, anon;
grant execute on function public.pending_students() to authenticated;
grant execute on function public.approve_student(uuid) to authenticated;
grant execute on function public.block_student(uuid) to authenticated;

-- 5. «Видалити учня» також закриває доступ (акаунт повертається в заявки)
create or replace function public.remove_student(sid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_teacher_of(sid) then raise exception 'not your student'; end if;
  perform public.reset_student(sid);
  delete from public.teacher_students where teacher_id = auth.uid() and student_id = sid;
  if not exists (select 1 from public.teacher_students where student_id = sid) then
    update public.profiles set status = 'pending' where id = sid and role = 'student';
  end if;
end $$;
