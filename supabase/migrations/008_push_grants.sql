-- ============================================================
-- SCIO Trainer · 008: дозволи для функції сповіщень
-- Вставте весь файл у Supabase → SQL Editor → Run. Можна запускати повторно.
--
-- Функція push-reminders працює від імені сервера (роль service_role). У нових проєктах Supabase
-- нові таблиці не отримують дозволів автоматично, тому видаємо їх явно — лише серверу.
-- ============================================================

grant usage on schema public to service_role;

grant select, insert, update, delete on public.push_subscriptions to service_role;
grant select, insert, update, delete on public.push_log to service_role;
grant select on public.app_config to service_role;

-- що функція читає, щоб вирішити, кому й що нагадати
grant select on public.profiles, public.teacher_students, public.student_settings,
  public.review_log, public.item_attempts, public.game_sessions, public.word_progress
  to service_role;

grant execute on function public.push_cron_ok(text) to service_role;
