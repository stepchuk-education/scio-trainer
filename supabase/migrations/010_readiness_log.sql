-- ============================================================
-- SCIO Trainer · 010: щоденна готовність учня (для звіту батькам)
-- Застосунок рахує готовність (lib/readiness.ts → preparation) і раз на день
-- записує її сюди через save_readiness. Таблицю читає лише функція parent_report.
-- Можна запускати повторно.
-- ============================================================

create table if not exists public.readiness_log (
  student_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  value numeric not null check (value between 0 and 100),
  updated_at timestamptz not null default now(),
  primary key (student_id, day)
);
alter table public.readiness_log enable row level security;
revoke all on public.readiness_log from anon, authenticated;

-- пише сама учениця або її викладач; за день лишається найбільше значення
create or replace function public.save_readiness(p_student uuid, p_value numeric)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not (auth.uid() = p_student or public.is_teacher_of(p_student)) then
    raise exception 'not allowed';
  end if;
  if p_value is null or p_value < 0 or p_value > 100 then return; end if;
  insert into readiness_log (student_id, day, value)
  values (p_student, (now() at time zone 'Europe/Prague')::date, round(p_value, 1))
  on conflict (student_id, day) do update
    set value = greatest(readiness_log.value, excluded.value), updated_at = now();
end $$;

revoke all on function public.save_readiness(uuid, numeric) from public;
grant execute on function public.save_readiness(uuid, numeric) to authenticated;
