-- Optional onboarding: favourite topics + "has seen the welcome step". Users can edit only their own row (existing profile RLS).
alter table public.profiles
  add column interests text[] not null default '{}',
  add column onboarded_at timestamptz,
  add constraint profiles_interests_max check (cardinality(interests) <= 8);

-- Everyone who already has an account skips the welcome step.
update public.profiles set onboarded_at = now() where onboarded_at is null;
