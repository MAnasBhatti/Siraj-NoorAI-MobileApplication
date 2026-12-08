-- ============================================================================
-- Migration: Recitation attempt + Tajweed mistake history (Phase 2)
-- Date: 2026-12-03
--
-- HOW TO APPLY: Paste this whole file into the Supabase Dashboard
-- (SQL Editor -> New query) for the NoorKids project and run it once.
-- It is safe to re-run: tables use IF NOT EXISTS and policies are dropped
-- and recreated.
--
-- Tables:
--   public.recitation_attempts  - one row per graded PracticeRecitation attempt
--   public.recitation_mistakes  - one row per incorrect word in an attempt
--
-- RLS follows the same pattern as public.quran_progress in schema.sql:
-- users can only select/insert their own rows (auth.uid() = user_id),
-- plus admins can view all rows via the existing is_admin() helper.
-- ============================================================================

-- recitation_attempts table
create table if not exists public.recitation_attempts (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references auth.users(id) on delete cascade not null,
    surah_number integer not null,
    ayah_number integer not null,
    score integer not null default 0,
    total_words integer not null default 0,
    correct_words integer not null default 0,
    peeked boolean not null default false,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- recitation_mistakes table
create table if not exists public.recitation_mistakes (
    id uuid default gen_random_uuid() primary key,
    attempt_id uuid references public.recitation_attempts(id) on delete cascade not null,
    user_id uuid references auth.users(id) on delete cascade not null,
    word text not null,
    issue text,
    letter text,
    note text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Indexes for history lists and weak-spot aggregation
create index if not exists recitation_attempts_user_created_idx
    on public.recitation_attempts (user_id, created_at desc);

create index if not exists recitation_mistakes_user_issue_idx
    on public.recitation_mistakes (user_id, issue);

create index if not exists recitation_mistakes_attempt_idx
    on public.recitation_mistakes (attempt_id);

-- RLS Policies — recitation_attempts
alter table public.recitation_attempts enable row level security;

drop policy if exists "Users can view their own recitation attempts" on public.recitation_attempts;
create policy "Users can view their own recitation attempts"
    on public.recitation_attempts for select
    using ( auth.uid() = user_id );

drop policy if exists "Users can insert their own recitation attempts" on public.recitation_attempts;
create policy "Users can insert their own recitation attempts"
    on public.recitation_attempts for insert
    with check ( auth.uid() = user_id );

drop policy if exists "Admins can view all recitation attempts" on public.recitation_attempts;
create policy "Admins can view all recitation attempts"
    on public.recitation_attempts for select
    using ( is_admin(auth.uid()) );

-- RLS Policies — recitation_mistakes
alter table public.recitation_mistakes enable row level security;

drop policy if exists "Users can view their own recitation mistakes" on public.recitation_mistakes;
create policy "Users can view their own recitation mistakes"
    on public.recitation_mistakes for select
    using ( auth.uid() = user_id );

drop policy if exists "Users can insert their own recitation mistakes" on public.recitation_mistakes;
create policy "Users can insert their own recitation mistakes"
    on public.recitation_mistakes for insert
    with check ( auth.uid() = user_id );

drop policy if exists "Admins can view all recitation mistakes" on public.recitation_mistakes;
create policy "Admins can view all recitation mistakes"
    on public.recitation_mistakes for select
    using ( is_admin(auth.uid()) );
