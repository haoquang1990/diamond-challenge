-- Story 080: a sender may cheer the same person (or household) up to 3 times a UTC day, not once.
-- The limit is the existing `cheers_per_day` setting read by cheers_enforce_daily_limit().
update public.app_config set value = '3' where key = 'cheers_per_day';
