-- Linalog: rode uma vez no SQL Editor do Supabase. Pode ser rodado de novo sem perder dados.
create table if not exists public.registros (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  colecao text not null,
  id text not null,
  dados jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null,
  apagado boolean not null default false,
  sincronizado_em timestamptz not null default now(),
  primary key (user_id, colecao, id)
);

create index if not exists registros_sincronizacao on public.registros (user_id, sincronizado_em);

-- Cada conta só enxerga e altera os próprios dados.
alter table public.registros enable row level security;

drop policy if exists "dados do próprio usuário" on public.registros;
create policy "dados do próprio usuário" on public.registros
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.registros from anon;
grant select, insert, update on public.registros to authenticated;

-- A alteração mais recente vence: uma edição antiga, feita offline, não sobrescreve uma nova.
create or replace function public.registros_antes_de_gravar() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.atualizado_em < old.atualizado_em then
    return null;
  end if;
  new.sincronizado_em := clock_timestamp();
  return new;
end;
$$;

drop trigger if exists registros_antes_de_gravar on public.registros;
create trigger registros_antes_de_gravar before insert or update on public.registros
  for each row execute function public.registros_antes_de_gravar();
