-- Daymark schema: cohorts, their learners, the course modules they work through,
-- graded assessments, and per-day study activity. The app only ever reads.

create extension if not exists pgcrypto;

create table public.cohorts (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  term        text not null,
  starts_on   date not null,
  ends_on     date not null,
  created_at  timestamptz not null default now(),
  check (ends_on > starts_on)
);

-- Which signed-in staff can see which cohort.
create table public.cohort_instructors (
  cohort_id  uuid not null references public.cohorts (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  primary key (cohort_id, user_id)
);

create table public.students (
  id         uuid primary key default gen_random_uuid(),
  cohort_id  uuid not null references public.cohorts (id) on delete cascade,
  full_name  text not null,
  email      text not null,
  joined_on  date not null,
  unique (cohort_id, email)
);
create index students_cohort_idx on public.students (cohort_id);

create table public.modules (
  id         uuid primary key default gen_random_uuid(),
  cohort_id  uuid not null references public.cohorts (id) on delete cascade,
  position   int  not null,
  title      text not null,
  due_on     date not null,
  unique (cohort_id, position)
);

create table public.assessments (
  id         uuid primary key default gen_random_uuid(),
  module_id  uuid not null references public.modules (id) on delete cascade,
  title      text not null,
  max_score  numeric(6,2) not null check (max_score > 0)
);
create index assessments_module_idx on public.assessments (module_id);

create type public.progress_status as enum ('not_started', 'in_progress', 'completed');

create table public.module_progress (
  student_id    uuid not null references public.students (id) on delete cascade,
  module_id     uuid not null references public.modules (id) on delete cascade,
  status        public.progress_status not null default 'not_started',
  completed_at  timestamptz,
  primary key (student_id, module_id),
  check ((status = 'completed') = (completed_at is not null))
);

create table public.scores (
  student_id     uuid not null references public.students (id) on delete cascade,
  assessment_id  uuid not null references public.assessments (id) on delete cascade,
  score          numeric(6,2) not null check (score >= 0),
  submitted_at   timestamptz not null,
  primary key (student_id, assessment_id)
);

create table public.activity (
  student_id  uuid not null references public.students (id) on delete cascade,
  day         date not null,
  minutes     int  not null check (minutes between 0 and 1440),
  primary key (student_id, day)
);
create index activity_day_idx on public.activity (day);

-- ---------------------------------------------------------------------------
-- Row-level security: an instructor reads only the cohorts they are attached to.
-- No insert/update/delete policies exist, so the anon key can never write.
-- ---------------------------------------------------------------------------

create or replace function public.is_cohort_instructor(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.cohort_instructors ci
    where ci.cohort_id = target and ci.user_id = (select auth.uid())
  );
$$;
revoke execute on function public.is_cohort_instructor(uuid) from public, anon;
grant execute on function public.is_cohort_instructor(uuid) to authenticated;

alter table public.cohorts            enable row level security;
alter table public.cohort_instructors enable row level security;
alter table public.students           enable row level security;
alter table public.modules            enable row level security;
alter table public.assessments        enable row level security;
alter table public.module_progress    enable row level security;
alter table public.scores             enable row level security;
alter table public.activity           enable row level security;

create policy "instructors read their cohorts" on public.cohorts
  for select to authenticated using (public.is_cohort_instructor(id));

create policy "instructors read own memberships" on public.cohort_instructors
  for select to authenticated using (user_id = (select auth.uid()));

create policy "instructors read students" on public.students
  for select to authenticated using (public.is_cohort_instructor(cohort_id));

create policy "instructors read modules" on public.modules
  for select to authenticated using (public.is_cohort_instructor(cohort_id));

create policy "instructors read assessments" on public.assessments
  for select to authenticated using (
    exists (select 1 from public.modules m
            where m.id = module_id and public.is_cohort_instructor(m.cohort_id)));

create policy "instructors read progress" on public.module_progress
  for select to authenticated using (
    exists (select 1 from public.students s
            where s.id = student_id and public.is_cohort_instructor(s.cohort_id)));

create policy "instructors read scores" on public.scores
  for select to authenticated using (
    exists (select 1 from public.students s
            where s.id = student_id and public.is_cohort_instructor(s.cohort_id)));

create policy "instructors read activity" on public.activity
  for select to authenticated using (
    exists (select 1 from public.students s
            where s.id = student_id and public.is_cohort_instructor(s.cohort_id)));
