-- Story 089: a "Bắt đầu với Diamond" step done gives XP once, as a personal `onboarding_step`
-- event ({ stepId, xp }) that syncs with my progress; it is not a "Việc làm".
alter table public.personal_events drop constraint personal_events_type_check;
alter table public.personal_events add constraint personal_events_type_check
  check (type in ('lesson_completed', 'activity_logged', 'settings_changed', 'cheer_sent', 'onboarding_step'));
