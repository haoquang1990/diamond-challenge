-- Bug 2026-12-07: the app syncs `onboardingCollapsed` (story 089) and `priorityPerson` (stories
-- 099-100) through personal_events, but the check refused them, and one refused row stopped every
-- later push and the pull for that account. Accept both.
alter table public.personal_events drop constraint personal_events_settings_progress_only;
alter table public.personal_events add constraint personal_events_settings_progress_only
  check (type <> 'settings_changed'
         or payload ?| array['achievementAcknowledged', 'stageAcknowledged', 'achievementsSeeded', 'badgesSeeded', 'contactSort', 'xpGoal',
                             'onboardingCollapsed', 'priorityPerson']);
