-- Panel de edición de la página de Carlos.
-- Cualquiera puede crear una cuenta, pero solo los correos de "editores" pueden leer o cambiar algo.

create table public.editores (email text primary key check (email = lower(email)));

create table public.sitio (
  id int primary key default 1 check (id = 1),
  borrador jsonb,
  borrador_en timestamptz not null default now(),
  publicado jsonb,
  publicado_en timestamptz
);
insert into public.sitio (id) values (1);

create table public.versiones (
  id bigint generated always as identity primary key,
  contenido jsonb not null,
  creado timestamptz not null default now(),
  autor uuid default auth.uid()
);

-- Dirección que avisa al hosting que vuelva a generar el sitio. Sin políticas: solo la leen las funciones de abajo.
create table public.ajustes (id int primary key default 1 check (id = 1), gancho_publicacion text);
insert into public.ajustes (id) values (1);

alter table public.editores enable row level security;
alter table public.sitio enable row level security;
alter table public.versiones enable row level security;
alter table public.ajustes enable row level security;

create function public.es_editor() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join public.editores e on e.email = lower(u.email)
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
  );
$$;

create policy "editores leen el sitio" on public.sitio for select to authenticated using ((select public.es_editor()));
create policy "editores leen versiones" on public.versiones for select to authenticated using ((select public.es_editor()));

-- Guarda solo si nadie más guardó desde que se abrió. Devuelve la marca nueva, o null si hubo conflicto.
create function public.guardar_borrador(p_contenido jsonb, p_marca timestamptz) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare nueva timestamptz;
begin
  if not public.es_editor() then raise exception 'sin permiso' using errcode = '42501'; end if;
  if p_contenido is null or jsonb_typeof(p_contenido) <> 'object' or pg_column_size(p_contenido) > 2000000 then
    raise exception 'contenido no válido' using errcode = '22023';
  end if;
  update public.sitio set borrador = p_contenido, borrador_en = clock_timestamp()
    where id = 1 and borrador_en = p_marca returning borrador_en into nueva;
  return nueva;
end $$;

create function public.publicar(p_marca timestamptz) returns text
language plpgsql security definer set search_path = '' as $$
declare c jsonb;
begin
  if not public.es_editor() then raise exception 'sin permiso' using errcode = '42501'; end if;
  update public.sitio set publicado = borrador, publicado_en = now()
    where id = 1 and borrador_en = p_marca and borrador is not null returning publicado into c;
  if c is null then raise exception 'conflicto'; end if;
  insert into public.versiones (contenido) values (c);
  delete from public.versiones where id not in (select id from public.versiones order by id desc limit 30);
  return (select gancho_publicacion from public.ajustes where id = 1);
end $$;

-- Lo publicado ya es público en el sitio; lo lee el proceso que genera las páginas.
create function public.contenido_publicado() returns jsonb
language sql stable security definer set search_path = '' as $$ select publicado from public.sitio where id = 1 $$;

revoke all on public.editores, public.sitio, public.versiones, public.ajustes from anon, authenticated;
grant select on public.sitio, public.versiones to authenticated;
revoke execute on function public.es_editor(), public.guardar_borrador(jsonb, timestamptz), public.publicar(timestamptz), public.contenido_publicado() from public, anon, authenticated;
grant execute on function public.es_editor(), public.guardar_borrador(jsonb, timestamptz), public.publicar(timestamptz) to authenticated;
grant execute on function public.contenido_publicado() to anon, authenticated;

-- Imágenes: se ven en público, solo los editores suben. Nadie borra desde el panel para no romper versiones anteriores.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('imagenes', 'imagenes', true, 8388608, array['image/jpeg', 'image/png']);
create policy "editores suben imágenes" on storage.objects for insert to authenticated
  with check (bucket_id = 'imagenes' and (select public.es_editor()));
