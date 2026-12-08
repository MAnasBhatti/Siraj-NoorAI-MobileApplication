-- quran_progress table
create table public.quran_progress (
    id uuid default gen_random_uuid() primary key,
    user_id uuid references auth.users(id) on delete cascade not null,
    surah_number integer not null,
    ayah_number integer not null,
    best_score integer default 0,
    attempts integer default 0,
    last_practiced_at timestamp with time zone default timezone('utc'::text, now()) not null,
    
    unique(user_id, surah_number, ayah_number)
);

-- RLS Policies
alter table public.quran_progress enable row level security;

create policy "Users can view their own quran progress"
    on public.quran_progress for select
    using ( auth.uid() = user_id );

create policy "Users can insert their own quran progress"
    on public.quran_progress for insert
    with check ( auth.uid() = user_id );

create policy "Users can update their own quran progress"
    on public.quran_progress for update
    using ( auth.uid() = user_id );

-- recitation_attempts + recitation_mistakes tables (Phase 2, 2026-12-03)
-- Full idempotent migration (the one to run in the SQL Editor):
--   supabase/migrations/20261203_recitation_history.sql
create table public.recitation_attempts (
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

create table public.recitation_mistakes (
    id uuid default gen_random_uuid() primary key,
    attempt_id uuid references public.recitation_attempts(id) on delete cascade not null,
    user_id uuid references auth.users(id) on delete cascade not null,
    word text not null,
    issue text,
    letter text,
    note text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS Policies (same own-rows pattern as quran_progress; admins can view all)
alter table public.recitation_attempts enable row level security;
alter table public.recitation_mistakes enable row level security;

create policy "Users can view their own recitation attempts"
    on public.recitation_attempts for select
    using ( auth.uid() = user_id );

create policy "Users can insert their own recitation attempts"
    on public.recitation_attempts for insert
    with check ( auth.uid() = user_id );

create policy "Users can view their own recitation mistakes"
    on public.recitation_mistakes for select
    using ( auth.uid() = user_id );

create policy "Users can insert their own recitation mistakes"
    on public.recitation_mistakes for insert
    with check ( auth.uid() = user_id );

-- (Admin view-all policies for these two tables are in the migration file,
--  since they depend on is_admin() which is defined further below.)

-- ADMIN AUTHORIZATION MIGRATION
alter table public.users add column if not exists is_admin boolean not null default false;

-- Security definer function to avoid infinite recursion in RLS
create or replace function is_admin(uid uuid) returns boolean
language sql security definer stable as $$
  select coalesce((select is_admin from users where id = uid), false);
$$;

-- Grant admins access to users
create policy "Admins can view all users"
    on public.users for select
    using ( is_admin(auth.uid()) );

create policy "Admins can update all users"
    on public.users for update
    using ( is_admin(auth.uid()) );

-- Grant admins access to reading_progress
create policy "Admins can view all reading progress"
    on public.reading_progress for select
    using ( is_admin(auth.uid()) );

create policy "Admins can view all user stats"
    on public.user_stats for select
    using ( is_admin(auth.uid()) );
