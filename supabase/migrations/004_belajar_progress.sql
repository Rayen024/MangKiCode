-- Tabel untuk menyimpan progres modul pembelajaran & latihan per user
create table if not exists public.user_module_progress (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  completed_lessons jsonb not null default '[]'::jsonb,
  completed_exercise_sets jsonb not null default '{}'::jsonb,
  last_position jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Aktifkan Row Level Security
alter table public.user_module_progress enable row level security;

-- Kebijakan RLS: user hanya dapat membaca, menambah, dan mengubah progres modul miliknya sendiri
drop policy if exists "module_progress_own" on public.user_module_progress;
create policy "module_progress_own" on public.user_module_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
