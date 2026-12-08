-- Schéma de base — brouillon à appliquer sur le projet Supabase.
-- Chaque table est protégée par RLS : une personne ne voit que ses lignes.
-- Aucune colonne de score, de série ou de pénalité : le journal du sas est un
-- souvenir, jamais une note.

create extension if not exists "pgcrypto";

do $$
begin
  if not exists (select 1 from pg_type where typname = 'type_contenu') then
    create type public.type_contenu as enum ('voix', 'photo', 'texte', 'defi');
  end if;
end $$;

create table if not exists public.profils (
  id uuid primary key references auth.users (id) on delete cascade,
  surnom text,
  cree_le timestamptz not null default now()
);

create table if not exists public.contenus (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null references public.profils (id) on delete cascade,
  type public.type_contenu not null,
  titre text not null,
  corps text,
  chemin_fichier text,
  effet text,
  cree_le timestamptz not null default now()
);

create table if not exists public.buts (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null references public.profils (id) on delete cascade,
  titre text not null,
  pourquoi text,
  archive boolean not null default false,
  cree_le timestamptz not null default now()
);

create table if not exists public.micro_etapes (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null references public.profils (id) on delete cascade,
  but_id uuid not null references public.buts (id) on delete cascade,
  titre text not null,
  ordre int not null default 0,
  faite_le timestamptz
);

create table if not exists public.passages_sas (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null references public.profils (id) on delete cascade,
  contenu_id uuid references public.contenus (id) on delete set null,
  duree_secondes int not null default 90,
  ressenti text,
  cree_le timestamptz not null default now()
);

create index if not exists contenus_profil_idx on public.contenus (profil_id);
create index if not exists micro_etapes_profil_idx on public.micro_etapes (profil_id);
create index if not exists passages_sas_profil_idx on public.passages_sas (profil_id);

alter table public.profils enable row level security;
alter table public.contenus enable row level security;
alter table public.buts enable row level security;
alter table public.micro_etapes enable row level security;
alter table public.passages_sas enable row level security;

create policy "profil: lecture et écriture de soi"
  on public.profils for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "contenus: propriétaire seulement"
  on public.contenus for all
  using (auth.uid() = profil_id)
  with check (auth.uid() = profil_id);

create policy "buts: propriétaire seulement"
  on public.buts for all
  using (auth.uid() = profil_id)
  with check (auth.uid() = profil_id);

create policy "micro_etapes: propriétaire seulement"
  on public.micro_etapes for all
  using (auth.uid() = profil_id)
  with check (auth.uid() = profil_id);

create policy "passages_sas: propriétaire seulement"
  on public.passages_sas for all
  using (auth.uid() = profil_id)
  with check (auth.uid() = profil_id);
