-- ============================================================
-- SCIO Trainer · SQL етапу 3: відмітки учня в теорії й секретиках.
-- Supabase → SQL Editor → New query → вставити все → Run.
-- Повторний запуск безпечний (нічого не видаляє).
-- ============================================================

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
