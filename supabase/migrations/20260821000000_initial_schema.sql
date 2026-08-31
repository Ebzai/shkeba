-- Shkeba Platform Initial Schema Migration
-- Version: 1.0.0 (Phase 5)
-- Description: Core schema for Profiles, Rooms, Room Players, Matches, Match Snapshots, and Round Results with strict RLS.

-- Enable UUID generation extension if needed
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. PROFILES TABLE
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_length check (char_length(username) >= 1 and char_length(username) <= 30)
);

-- ============================================================================
-- 2. ROOMS TABLE
-- ============================================================================
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique,
  host_player_id uuid not null references public.profiles(id),
  status text not null default 'lobby' check (status in ('lobby', 'in_match', 'paused', 'abandoned', 'closed')),
  max_players smallint not null default 4 check (max_players = 4),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint room_code_format check (char_length(room_code) between 3 and 12)
);

-- ============================================================================
-- 3. ROOM PLAYERS / MEMBERSHIPS TABLE
-- ============================================================================
create table if not exists public.room_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  seat smallint not null check (seat between 0 and 3),
  team smallint not null check (team = seat % 2),
  is_host boolean not null default false,
  is_connected boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_room_players_seat unique (room_id, seat),
  constraint uq_room_players_user unique (room_id, user_id)
);

-- ============================================================================
-- 4. MATCHES TABLE
-- ============================================================================
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress', 'paused', 'finished', 'abandoned')),
  rules_version text not null default '1.0.0',
  target_score integer not null default 61 check (target_score >= 61),
  current_state_version integer not null default 0 check (current_state_version >= 0),
  winner_team smallint check (winner_team in (0, 1) or winner_team is null),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  finished_at timestamptz
);

-- ============================================================================
-- 5. MATCH SNAPSHOTS TABLE (Authoritative Game State Persistence & Recovery)
-- ============================================================================
create table if not exists public.match_snapshots (
  id bigint generated always as identity primary key,
  match_id uuid not null references public.matches(id) on delete cascade,
  state_version integer not null check (state_version >= 0),
  rules_version text not null,
  phase text not null,
  serialized_state jsonb not null,
  created_at timestamptz not null default now(),
  constraint uq_match_snapshots_version unique (match_id, state_version)
);

-- ============================================================================
-- 6. ROUND RESULTS TABLE (Historical Round Breakdowns)
-- ============================================================================
create table if not exists public.round_results (
  id bigint generated always as identity primary key,
  match_id uuid not null references public.matches(id) on delete cascade,
  round_number integer not null check (round_number >= 1),
  team0_points integer not null default 0,
  team1_points integer not null default 0,
  team0_match_score integer not null default 0,
  team1_match_score integer not null default 0,
  round_score_breakdown jsonb not null,
  created_at timestamptz not null default now(),
  constraint uq_round_results_round unique (match_id, round_number)
);

-- ============================================================================
-- 7. PERFORMANCE INDEXES
-- ============================================================================
create index if not exists idx_rooms_room_code on public.rooms(room_code);
create index if not exists idx_rooms_host on public.rooms(host_player_id);
create index if not exists idx_rooms_status on public.rooms(status);
create index if not exists idx_room_players_room_id on public.room_players(room_id);
create index if not exists idx_room_players_user_id on public.room_players(user_id);
create index if not exists idx_matches_room_id on public.matches(room_id);
create index if not exists idx_matches_status on public.matches(status);
create index if not exists idx_match_snapshots_match_version on public.match_snapshots(match_id, state_version desc);
create index if not exists idx_round_results_match_round on public.round_results(match_id, round_number);

-- ============================================================================
-- 8. ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.matches enable row level security;
alter table public.match_snapshots enable row level security;
alter table public.round_results enable row level security;

-- Profiles Policies
create policy "Profiles are viewable by authenticated users"
  on public.profiles
  for select
  to authenticated
  using (true);

create policy "Users can insert their own profile"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Rooms Policies
-- Authenticated users can view rooms (e.g., public lobbies or active games)
create policy "Rooms viewable by authenticated users"
  on public.rooms
  for select
  to authenticated
  using (true);

-- Room Players Policies
create policy "Room players viewable by authenticated users"
  on public.room_players
  for select
  to authenticated
  using (true);

-- Matches Policies
create policy "Matches viewable by room participants"
  on public.matches
  for select
  to authenticated
  using (
    exists (
      select 1 from public.room_players
      where room_players.room_id = matches.room_id
        and room_players.user_id = (select auth.uid())
    )
  );

-- Round Results Policies
create policy "Round results viewable by match participants"
  on public.round_results
  for select
  to authenticated
  using (
    exists (
      select 1 from public.matches
      join public.room_players on room_players.room_id = matches.room_id
      where matches.id = round_results.match_id
        and room_players.user_id = (select auth.uid())
    )
  );

-- Match Snapshots Policies:
-- Intentionally NO client policies for authenticated / anon roles on match_snapshots.
-- Authoritative state containing private hand cards must only be accessed by the Game Server using service_role.
