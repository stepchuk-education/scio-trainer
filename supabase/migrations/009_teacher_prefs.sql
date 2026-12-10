-- ============================================================
-- SCIO Trainer · 009: налаштування викладача (порядок учнів, закріплені, прапорці)
-- Вставте весь файл у Supabase → SQL Editor → Run. Можна запускати повторно.
--
-- Порядок у списку учнів, закріплені зверху і прапорці («зв'язатися», «перевірити»…) —
-- однакові на телефоні й ноутбуці. Кожен викладач бачить і змінює лише свій рядок; учні його не бачать.
-- ============================================================

create table if not exists public.teacher_prefs (
  teacher_id uuid primary key references public.profiles (id) on delete cascade,
  prefs jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.teacher_prefs enable row level security;
drop policy if exists "own prefs" on public.teacher_prefs;
create policy "own prefs" on public.teacher_prefs
  for all to authenticated using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());

-- у цьому проєкті нові таблиці не отримують дозволів автоматично — видаємо явно
grant select, insert, update, delete on public.teacher_prefs to authenticated;
