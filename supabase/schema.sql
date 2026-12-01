-- ============================================================
-- SCIO Trainer · схема бази даних (Етап 1)
-- Вставте весь файл у Supabase → SQL Editor → Run.
-- Скрипт можна запускати повторно: він нічого не видаляє.
-- ============================================================

-- ---------- Профілі та ролі ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  role text not null default 'student' check (role in ('student', 'teacher')),
  created_at timestamptz not null default now()
);

create table if not exists public.teacher_students (
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (teacher_id, student_id)
);

-- профіль створюється автоматично під час першого входу
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name) values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- чи є поточний користувач викладачем цього учня
create or replace function public.is_teacher_of(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from teacher_students where teacher_id = auth.uid() and student_id = sid)
$$;

create or replace function public.is_teacher() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'teacher')
$$;

-- ---------- Дані учня ----------
create table if not exists public.word_progress (
  student_id uuid not null references public.profiles (id) on delete cascade,
  word_id text not null,
  status text not null check (status in ('new', 'not_yet', 'learned', 'known')),
  due date,
  interval int not null default 0,
  reps int not null default 0,
  lapses int not null default 0,
  updated_at timestamptz not null,
  synced_at timestamptz not null default now(),
  primary key (student_id, word_id)
);

create table if not exists public.review_log (
  id uuid primary key,
  student_id uuid not null references public.profiles (id) on delete cascade,
  word_id text not null,
  action text not null,
  mode text not null,
  day date not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted boolean not null default false,
  synced_at timestamptz not null default now()
);

create table if not exists public.game_sessions (
  id uuid primary key,
  student_id uuid not null references public.profiles (id) on delete cascade,
  game text not null,
  score int not null,
  total int not null,
  duration_s int not null,
  day date not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted boolean not null default false,
  synced_at timestamptz not null default now()
);

create table if not exists public.custom_words (
  id uuid primary key,
  student_id uuid not null references public.profiles (id) on delete cascade,
  en text not null,
  ua text not null,
  example text not null default '',
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted boolean not null default false,
  synced_at timestamptz not null default now()
);

create table if not exists public.student_settings (
  student_id uuid primary key references public.profiles (id) on delete cascade,
  attempt1 date not null default '2027-01-30',
  attempt2 date not null default '2027-02-15',
  rules jsonb not null default '["","",""]',
  updated_at timestamptz not null,
  synced_at timestamptz not null default now()
);

create table if not exists public.test_results (
  id uuid primary key,
  student_id uuid not null references public.profiles (id) on delete cascade,
  exam text not null check (exam in ('en', 'gap')),
  kind text not null check (kind in ('real', 'mock')),
  date date not null,
  correct int not null,
  wrong int not null,
  skipped int not null,
  wf_filled int,
  score double precision not null,
  percentile double precision,
  by_section jsonb,
  note text not null default '',
  updated_at timestamptz not null,
  deleted boolean not null default false,
  synced_at timestamptz not null default now()
);

create table if not exists public.week_status (
  student_id uuid not null references public.profiles (id) on delete cascade,
  week_n int not null,
  done boolean not null default false,
  comment text not null default '',
  updated_at timestamptz not null,
  synced_at timestamptz not null default now(),
  primary key (student_id, week_n)
);

create index if not exists review_log_student_synced on public.review_log (student_id, synced_at);
create index if not exists game_sessions_student_synced on public.game_sessions (student_id, synced_at);
create index if not exists word_progress_student_synced on public.word_progress (student_id, synced_at);

-- ---------- Синхронізація: synced_at ставить сервер; старіші зміни не перезаписують новіші ----------
create or replace function public.sync_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return old; -- офлайн-зміна, старіша за вже збережену: ігноруємо
  end if;
  new.synced_at := clock_timestamp();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['word_progress','review_log','game_sessions','custom_words','student_settings','test_results','week_status'] loop
    execute format('drop trigger if exists %I_sync on public.%I', t, t);
    execute format('create trigger %I_sync before insert or update on public.%I for each row execute function public.sync_guard()', t, t);
  end loop;
end $$;

-- ---------- Правила доступу (RLS) ----------
alter table public.profiles enable row level security;
alter table public.teacher_students enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for select using (id = auth.uid() or public.is_teacher_of(id));
drop policy if exists "update own name" on public.profiles;
create policy "update own name" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- роль змінювати сам користувач не може
create or replace function public.protect_role() returns trigger language plpgsql as $$
begin
  if new.role is distinct from old.role and current_user = 'authenticated' then
    new.role := old.role;
  end if;
  return new;
end $$;
drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role before update on public.profiles for each row execute function public.protect_role();

drop policy if exists "teacher sees links" on public.teacher_students;
create policy "teacher sees links" on public.teacher_students for select using (teacher_id = auth.uid() or student_id = auth.uid());

do $$
declare t text;
begin
  -- учень: повний доступ до своїх даних; викладач: читання даних своїх учнів
  foreach t in array array['word_progress','review_log','game_sessions','custom_words','student_settings','test_results','week_status'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "student own" on public.%I', t);
    execute format('create policy "student own" on public.%I for all using (student_id = auth.uid()) with check (student_id = auth.uid())', t);
    execute format('drop policy if exists "teacher read" on public.%I', t);
    execute format('create policy "teacher read" on public.%I for select using (public.is_teacher_of(student_id))', t);
  end loop;
  -- викладач також пише результати, статус тижнів і дати спроб
  foreach t in array array['student_settings','test_results','week_status'] loop
    execute format('drop policy if exists "teacher write" on public.%I', t);
    execute format('create policy "teacher write" on public.%I for insert with check (public.is_teacher_of(student_id))', t);
    execute format('drop policy if exists "teacher update" on public.%I', t);
    execute format('create policy "teacher update" on public.%I for update using (public.is_teacher_of(student_id)) with check (public.is_teacher_of(student_id))', t);
  end loop;
end $$;

-- ---------- Функції для кабінету викладача ----------
create or replace function public.link_student(student_email text) returns void
language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  if not public.is_teacher() then raise exception 'only teachers can add students'; end if;
  select id into sid from auth.users where lower(email) = lower(trim(student_email));
  if sid is null then raise exception 'user not found'; end if;
  insert into teacher_students (teacher_id, student_id) values (auth.uid(), sid) on conflict do nothing;
end $$;

create or replace function public.my_students()
returns table (id uuid, name text, email text, last_active timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, u.email::text,
    greatest((select max(created_at) from review_log r where r.student_id = p.id and not r.deleted),
             (select max(created_at) from game_sessions g where g.student_id = p.id and not g.deleted))
  from teacher_students ts
  join profiles p on p.id = ts.student_id
  join auth.users u on u.id = p.id
  where ts.teacher_id = auth.uid()
  order by p.name
$$;

-- ---------- Права ролей (нові проєкти Supabase не видають їх автоматично) ----------
-- Доступ мають лише залогінені користувачі; що саме їм видно — вирішують правила RLS вище.
grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.teacher_students to authenticated;
grant select, insert, update on
  public.word_progress, public.review_log, public.game_sessions, public.custom_words,
  public.student_settings, public.test_results, public.week_status
to authenticated;

revoke execute on function public.link_student(text) from public, anon;
revoke execute on function public.my_students() from public, anon;
grant execute on function public.link_student(text) to authenticated;
grant execute on function public.my_students() to authenticated;
grant execute on function public.is_teacher_of(uuid) to authenticated;
grant execute on function public.is_teacher() to authenticated;

-- ---------- Етап 2 (те саме, що migrations/002_stage2.sql) ----------

-- ---------- 1. Відповіді на вправи ----------
create table if not exists public.item_attempts (
  id uuid primary key,
  student_id uuid not null references public.profiles (id) on delete cascade,
  item_id text not null,
  answer text not null default '',
  correct boolean not null,
  skipped boolean not null default false,
  eliminated int,
  time_ms int not null default 0,
  context text not null,
  day date not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted boolean not null default false,
  synced_at timestamptz not null default now()
);
create index if not exists item_attempts_student_synced on public.item_attempts (student_id, synced_at);

drop trigger if exists item_attempts_sync on public.item_attempts;
create trigger item_attempts_sync before insert or update on public.item_attempts
  for each row execute function public.sync_guard();

alter table public.item_attempts enable row level security;
drop policy if exists "student own" on public.item_attempts;
create policy "student own" on public.item_attempts for all using (student_id = auth.uid()) with check (student_id = auth.uid());
drop policy if exists "teacher read" on public.item_attempts;
create policy "teacher read" on public.item_attempts for select using (public.is_teacher_of(student_id));

grant select, insert, update on public.item_attempts to authenticated;

-- «Остання активність» у списку учнів тепер враховує й вправи
create or replace function public.my_students()
returns table (id uuid, name text, email text, last_active timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, u.email::text,
    greatest((select max(created_at) from review_log r where r.student_id = p.id and not r.deleted),
             (select max(created_at) from game_sessions g where g.student_id = p.id and not g.deleted),
             (select max(created_at) from item_attempts a where a.student_id = p.id and not a.deleted))
  from teacher_students ts
  join profiles p on p.id = ts.student_id
  join auth.users u on u.id = p.id
  where ts.teacher_id = auth.uid()
  order by p.name
$$;
revoke execute on function public.my_students() from public, anon;
grant execute on function public.my_students() to authenticated;

-- ---------- 2. «Відкрити тиждень учню раніше» ----------
alter table public.week_status add column if not exists unlocked boolean not null default false;

-- ---------- 3. Правки контенту викладачем ----------
create table if not exists public.content_overrides (
  item_id text primary key,
  kind text not null check (kind in ('mcq', 'wf')),
  data jsonb not null default '{}',
  hidden boolean not null default false,
  is_new boolean not null default false,
  updated_by uuid references public.profiles (id) on delete set null default auth.uid(),
  updated_at timestamptz not null default now()
);
alter table public.content_overrides enable row level security;
drop policy if exists "everyone reads content" on public.content_overrides;
create policy "everyone reads content" on public.content_overrides for select using (auth.uid() is not null);
drop policy if exists "teachers edit content" on public.content_overrides;
create policy "teachers edit content" on public.content_overrides for all using (public.is_teacher()) with check (public.is_teacher());
grant select, insert, update, delete on public.content_overrides to authenticated;

-- ---------- Етап 3 (те саме, що migrations/003_theory.sql) ----------
create table if not exists public.theory_marks (
  student_id uuid not null references public.profiles (id) on delete cascade,
  topic text not null,
  status text check (status in ('got', 'review', 'lost')),
  views int not null default 0,
  first_seen timestamptz,
  last_seen timestamptz,
  updated_at timestamptz not null,
  synced_at timestamptz not null default now(),
  primary key (student_id, topic)
);
create index if not exists theory_marks_student_synced on public.theory_marks (student_id, synced_at);

drop trigger if exists theory_marks_sync on public.theory_marks;
create trigger theory_marks_sync before insert or update on public.theory_marks
  for each row execute function public.sync_guard();

alter table public.theory_marks enable row level security;
drop policy if exists "student own" on public.theory_marks;
create policy "student own" on public.theory_marks for all using (student_id = auth.uid()) with check (student_id = auth.uid());
drop policy if exists "teacher read" on public.theory_marks;
create policy "teacher read" on public.theory_marks for select using (public.is_teacher_of(student_id));

grant select, insert, update on public.theory_marks to authenticated;

-- ---------- SQL 004 (те саме, що migrations/004_reset.sql) ----------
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
