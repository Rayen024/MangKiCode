-- Tabel untuk menyimpan progres bintang permainan (block coding game) per user dan level
create table if not exists public.user_game_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  level_id integer not null,
  stars integer not null default 0 check (stars >= 0 and stars <= 3),
  updated_at timestamptz not null default now(),
  primary key (user_id, level_id)
);

-- Index untuk query berdasarkan user_id
create index if not exists idx_user_game_progress_user_id
  on public.user_game_progress (user_id);

-- Aktifkan Row Level Security
alter table public.user_game_progress enable row level security;

-- Kebijakan RLS: user hanya dapat membaca, menambah, dan mengubah progres miliknya sendiri
drop policy if exists "game_progress_own" on public.user_game_progress;
create policy "game_progress_own" on public.user_game_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
