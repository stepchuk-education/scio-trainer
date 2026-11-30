-- ============================================================
-- SCIO Trainer · SQL етапу 2 — ОДИН файл, запустити один раз.
-- Supabase → SQL Editor → New query → вставити все → Run.
-- Повторний запуск безпечний (нічого не видаляє).
-- Містить: відповіді на вправи · «відкрити тиждень раніше» · правки контенту викладачем
-- ============================================================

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
