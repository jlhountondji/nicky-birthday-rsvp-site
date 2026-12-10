-- Nicky's Birthday RSVP: exécuter dans Supabase > SQL Editor.
create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  attending boolean not null,
  guest_count integer not null default 0 check (guest_count >= 0 and guest_count <= 10),
  message text,
  created_at timestamptz not null default now()
);

alter table public.rsvps enable row level security;

-- Les invités peuvent uniquement envoyer une réponse.
grant usage on schema public to anon, authenticated;
grant insert on public.rsvps to anon, authenticated;
grant select on public.rsvps to authenticated;

drop policy if exists "public can submit RSVP" on public.rsvps;
drop policy if exists "authenticated admins can read RSVP" on public.rsvps;

create policy "public can submit RSVP"
on public.rsvps for insert
to anon, authenticated
with check (
  char_length(trim(full_name)) between 2 and 120
  and guest_count between 0 and 10
);

-- Seuls les utilisateurs authentifiés peuvent lire les réponses.
create policy "authenticated admins can read RSVP"
on public.rsvps for select
to authenticated
using (true);

-- Important : ne jamais exposer la clé service_role dans le navigateur.
