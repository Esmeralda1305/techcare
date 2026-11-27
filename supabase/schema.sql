-- TechCare: base de datos remota (PostgreSQL / Supabase).
-- Ejecutar completo en Supabase > SQL Editor. Se puede ejecutar varias veces.

create table if not exists public.diagnoses (
  user_id     uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  id          uuid        not null,
  device_type text        not null check (device_type in ('celular', 'computadora', 'tablet')),
  brand       text        not null check (char_length(brand) between 1 and 60),
  model       text        not null check (char_length(model) between 1 and 60),
  problem_id  text        not null check (problem_id in ('bateria','pantalla','lentitud','internet','sonido','encendido')),
  answers     jsonb       not null check (jsonb_typeof(answers) = 'object' and pg_column_size(answers) < 4000),
  causes      jsonb       not null check (jsonb_typeof(causes) = 'array' and pg_column_size(causes) < 4000),
  alerts      jsonb       not null default '[]' check (jsonb_typeof(alerts) = 'array' and pg_column_size(alerts) < 4000),
  resolved    boolean,
  created_at  timestamptz not null,
  updated_at  timestamptz not null,
  primary key (user_id, id)
);

create index if not exists diagnoses_user_created on public.diagnoses (user_id, created_at desc);

-- Un envío atrasado nunca sobrescribe una versión más reciente.
create or replace function public.keep_newest() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.updated_at < old.updated_at then return null; end if;
  return new;
end $$;

drop trigger if exists diagnoses_keep_newest on public.diagnoses;
create trigger diagnoses_keep_newest before update on public.diagnoses
  for each row execute function public.keep_newest();

-- Seguridad por fila: cada usuario solo ve y modifica sus propios diagnósticos.
alter table public.diagnoses enable row level security;

revoke all on public.diagnoses from anon;
grant select, insert, update, delete on public.diagnoses to authenticated;

drop policy if exists "leer propios" on public.diagnoses;
create policy "leer propios" on public.diagnoses for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "crear propios" on public.diagnoses;
create policy "crear propios" on public.diagnoses for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "editar propios" on public.diagnoses;
create policy "editar propios" on public.diagnoses for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "borrar propios" on public.diagnoses;
create policy "borrar propios" on public.diagnoses for delete to authenticated
  using ((select auth.uid()) = user_id);
