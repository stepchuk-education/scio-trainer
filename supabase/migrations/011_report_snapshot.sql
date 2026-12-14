-- ============================================================
-- SCIO Trainer · 011: знімок для звіту батькам (готовність + «коротко про тиждень»)
-- Застосунок (учениця або викладач) надсилає знімок через save_report_snapshot.
-- Готовність іде в readiness_log (найбільше за день), текст тижня — в report_snapshot.
-- Читає лише функція parent_report. Можна запускати повторно.
-- ============================================================

create table if not exists public.report_snapshot (
  student_id uuid primary key references public.profiles (id) on delete cascade,
  summary jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.report_snapshot enable row level security;
revoke all on public.report_snapshot from anon, authenticated;

create or replace function public.save_report_snapshot(p_student uuid, p_readiness numeric, p_summary jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not (auth.uid() = p_student or public.is_teacher_of(p_student)) then
    raise exception 'not allowed';
  end if;
  if p_readiness is not null and p_readiness between 0 and 100 then
    insert into readiness_log (student_id, day, value)
    values (p_student, (now() at time zone 'Europe/Prague')::date, round(p_readiness, 1))
    on conflict (student_id, day) do update
      set value = greatest(readiness_log.value, excluded.value), updated_at = now();
  end if;
  if p_summary is not null and jsonb_typeof(p_summary) = 'object' and octet_length(p_summary::text) < 20000 then
    insert into report_snapshot (student_id, summary) values (p_student, p_summary)
    on conflict (student_id) do update set summary = excluded.summary, updated_at = now();
  end if;
end $$;

revoke all on function public.save_report_snapshot(uuid, numeric, jsonb) from public;
grant execute on function public.save_report_snapshot(uuid, numeric, jsonb) to authenticated;
