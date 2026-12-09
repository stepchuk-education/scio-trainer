-- ============================================================
-- SCIO Trainer · 006: пуш-сповіщення
-- Вставте весь файл у Supabase → SQL Editor → Run. Можна запускати повторно.
--
-- Що робить:
--  1. push_subscriptions — телефони й браузери, які дозволили сповіщення (кожен бачить лише свої);
--  2. push_log — що й кому вже надіслано сьогодні (щоб не дублювати; бачить лише сервер);
--  3. app_config — публічний ключ сповіщень (його зберігає викладач у Settings);
--  4. щогодинний запуск функції push-reminders (вона сама вирішує, кому що надіслати: щоденне нагадування — у годину,
--     яку учень обрав у Settings (19:00 за замовчуванням), понеділок 9:00 — новий тиждень).
-- Секретний ключ сповіщень сюди НЕ потрапляє: він живе лише в Edge Function secrets.
-- ============================================================

-- 1. Підписки
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
-- о котрій годині (за часом Братислави) учень хоче щоденне нагадування; 19 — за замовчуванням
alter table public.push_subscriptions add column if not exists remind_hour int not null default 19;
alter table public.push_subscriptions drop constraint if exists push_subscriptions_hour_check;
alter table public.push_subscriptions add constraint push_subscriptions_hour_check check (remind_hour between 6 and 23);
alter table public.push_subscriptions enable row level security;
drop policy if exists "own push subscriptions" on public.push_subscriptions;
create policy "own push subscriptions" on public.push_subscriptions
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- 2. Журнал надісланого (лише сервер: політик немає)
create table if not exists public.push_log (
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  day date not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, kind, day)
);
alter table public.push_log enable row level security;

-- 3. Публічний ключ сповіщень
create table if not exists public.app_config (key text primary key, value text not null);
alter table public.app_config enable row level security;
drop policy if exists "app config is public" on public.app_config;
create policy "app config is public" on public.app_config for select to anon, authenticated using (true);
grant select on public.app_config to anon, authenticated;

create or replace function public.set_vapid_public(k text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_teacher() then raise exception 'only the teacher'; end if;
  insert into public.app_config (key, value) values ('vapid_public', k)
  on conflict (key) do update set value = excluded.value;
end $$;
grant execute on function public.set_vapid_public(text) to authenticated;

-- 4. Щогодинний запуск функції push-reminders
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- випадковий секрет для виклику функції: створюється тут і зберігається у Vault (його ніхто не копіює вручну)
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'push_cron_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'push_cron_secret');
  end if;
end $$;

-- функція перевіряє, що її викликав саме розклад (доступно лише серверу)
create or replace function public.push_cron_ok(token text) returns boolean
language sql security definer set search_path = public, vault as $$
  select exists (select 1 from vault.decrypted_secrets where name = 'push_cron_secret' and decrypted_secret = token)
$$;
revoke execute on function public.push_cron_ok(text) from public, anon, authenticated;

select cron.unschedule('scio-push') where exists (select 1 from cron.job where jobname = 'scio-push');
select cron.schedule('scio-push', '0 * * * *', $cron$
  select net.http_post(
    url := 'https://mdqaezioxaonkwesxndf.supabase.co/functions/v1/push-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer sb_publishable_I-JxKprdyJZ6EHToYlsmnQ_fK6mqtAI',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'push_cron_secret')
    ),
    body := '{}'::jsonb
  )
$cron$);
