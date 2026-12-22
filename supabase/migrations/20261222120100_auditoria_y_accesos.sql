set client_encoding = 'UTF8';

-- =====================================================================
-- Faro Visor · 2/3 · Funciones de rol, auditoría de cambios y de accesos
--
-- - Funciones auxiliares para las políticas RLS (rol de quien consulta).
-- - registro_acceso: inicios y cierres de sesión con IP y dispositivo,
--   escritos por la base (la IP sale de las cabeceras de la petición, no del
--   navegador).
-- - auditoria_cambios: quién cambió usuarios, entidades, testimonios e
--   imágenes del sitio (los reportes siguen en auditoria_reporte).
-- - auditoria_reporte: se completa la IP (la columna existía y nunca se usó)
--   y el autor sale de la sesión, no de lo que mande el navegador.
-- =====================================================================

-- ---------- funciones de rol ----------

create or replace function public.rol_actual()
returns text
language sql stable security definer
set search_path = ''
as $$
  select u.rol
  from public.usuario u
  where u.id = auth.uid()
    and coalesce(u.estado_cuenta, 'activo') <> 'inactivo'
$$;

create or replace function public.es_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce(public.rol_actual() in ('admin', 'admin_super'), false)
$$;

create or replace function public.es_superadmin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce(public.rol_actual() = 'admin_super', false)
$$;

-- Entidad activa vinculada a la cuenta (null si no es una cuenta de entidad).
create or replace function public.entidad_actual()
returns bigint
language sql stable security definer
set search_path = ''
as $$
  select e.id_entidad
  from public.entidad e
  where e.id_usuario::text = auth.uid()::text
    and coalesce(e.estado, 'activo') <> 'inactivo'
    and public.rol_actual() = 'entidad'
  order by e.id_entidad
  limit 1
$$;

-- IP de quien hace la petición. Supabase la recibe detrás de Cloudflare:
-- cf-connecting-ip la pone el proxy y el navegador no la puede falsificar.
create or replace function public.ip_cliente()
returns text
language sql stable
set search_path = ''
as $$
  select nullif(trim(coalesce(
    h ->> 'cf-connecting-ip',
    h ->> 'x-real-ip',
    split_part(h ->> 'x-forwarded-for', ',', 1)
  )), '')
  from (select coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json as h) as cabeceras
$$;

-- ---------- registro de accesos ----------

create table if not exists public.registro_acceso (
  id_acceso bigint generated always as identity primary key,
  id_usuario uuid references auth.users (id) on delete set null,
  evento text not null default 'inicio_sesion' check (evento in ('inicio_sesion', 'cierre_sesion')),
  ip text,
  agente text,
  fecha timestamptz not null default now(),
  ultima_actividad timestamptz not null default now()
);
create index if not exists registro_acceso_fecha_idx on public.registro_acceso (fecha desc);
create index if not exists registro_acceso_usuario_idx on public.registro_acceso (id_usuario, fecha desc);

comment on table public.registro_acceso is 'Inicios y cierres de sesión (IP y dispositivo). Solo lo lee el superadministrador.';

-- La aplicación la llama al abrir sesión y al cerrarla. La misma sesión
-- (mismo usuario, red y navegador) durante 30 minutos solo actualiza su
-- actividad, para no llenar la tabla con cada recarga de página.
create or replace function public.registrar_acceso(p_evento text default 'inicio_sesion', p_agente text default null)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_usuario uuid := auth.uid();
  v_ip text := public.ip_cliente();
  v_agente text := left(p_agente, 300);
  v_id bigint;
begin
  if v_usuario is null then
    return;
  end if;
  if p_evento not in ('inicio_sesion', 'cierre_sesion') then
    raise exception 'Evento de acceso no válido: %', p_evento;
  end if;

  if p_evento = 'inicio_sesion' then
    select a.id_acceso into v_id
    from public.registro_acceso a
    where a.id_usuario = v_usuario
      and a.evento = 'inicio_sesion'
      and a.ip is not distinct from v_ip
      and a.agente is not distinct from v_agente
      and a.ultima_actividad > now() - interval '30 minutes'
    order by a.ultima_actividad desc
    limit 1;

    if v_id is not null then
      update public.registro_acceso set ultima_actividad = now() where id_acceso = v_id;
    else
      insert into public.registro_acceso (id_usuario, evento, ip, agente) values (v_usuario, 'inicio_sesion', v_ip, v_agente);
    end if;
    update public.usuario set fecha_ultimo_acceso = now() where id = v_usuario;
  else
    insert into public.registro_acceso (id_usuario, evento, ip, agente) values (v_usuario, 'cierre_sesion', v_ip, v_agente);
  end if;
end;
$$;

revoke execute on function public.registrar_acceso(text, text) from public, anon;
grant execute on function public.registrar_acceso(text, text) to authenticated;

-- ---------- auditoría de cambios (fuera de los reportes) ----------

create table if not exists public.auditoria_cambios (
  id_cambio bigint generated always as identity primary key,
  tabla text not null,
  id_registro text,
  accion text not null check (accion in ('crear', 'editar', 'eliminar')),
  id_usuario uuid references auth.users (id) on delete set null,
  ip text,
  cambios jsonb,
  fecha timestamptz not null default now()
);
create index if not exists auditoria_cambios_fecha_idx on public.auditoria_cambios (fecha desc);
create index if not exists auditoria_cambios_usuario_idx on public.auditoria_cambios (id_usuario, fecha desc);

comment on table public.auditoria_cambios is 'Cambios en usuarios, entidades, testimonios e imágenes del sitio. Solo lo lee el superadministrador.';

-- Trigger genérico. Argumento: nombre de la columna que identifica la fila.
-- En una edición guarda solo los campos que cambiaron: {campo: {anterior, nuevo}}.
create or replace function public.auditar_cambio()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_antes jsonb;
  v_despues jsonb;
  v_cambios jsonb := '{}'::jsonb;
  v_campo text;
begin
  if tg_op in ('UPDATE', 'DELETE') then v_antes := to_jsonb(old); end if;
  if tg_op in ('UPDATE', 'INSERT') then v_despues := to_jsonb(new); end if;

  if tg_op = 'UPDATE' then
    for v_campo in select jsonb_object_keys(v_despues) loop
      -- Marcas de tiempo automáticas: no son un cambio de nadie
      continue when v_campo in ('fecha_ultimo_acceso', 'fecha_actualizacion', 'ultima_modificacion');
      if (v_antes -> v_campo) is distinct from (v_despues -> v_campo) then
        v_cambios := v_cambios || jsonb_build_object(v_campo, jsonb_build_object('anterior', v_antes -> v_campo, 'nuevo', v_despues -> v_campo));
      end if;
    end loop;
    if v_cambios = '{}'::jsonb then
      return null;
    end if;
  elsif tg_op = 'INSERT' then
    v_cambios := v_despues;
  else
    v_cambios := v_antes;
  end if;

  insert into public.auditoria_cambios (tabla, id_registro, accion, id_usuario, ip, cambios)
  values (
    tg_table_name,
    coalesce(v_despues, v_antes) ->> tg_argv[0],
    case tg_op when 'INSERT' then 'crear' when 'UPDATE' then 'editar' else 'eliminar' end,
    auth.uid(),
    public.ip_cliente(),
    v_cambios
  );
  return null;
end;
$$;

drop trigger if exists auditar_usuario on public.usuario;
create trigger auditar_usuario after insert or update or delete on public.usuario
  for each row execute function public.auditar_cambio('id');

drop trigger if exists auditar_entidad on public.entidad;
create trigger auditar_entidad after insert or update or delete on public.entidad
  for each row execute function public.auditar_cambio('id_entidad');

drop trigger if exists auditar_tipo_entidad on public.tipo_entidad;
create trigger auditar_tipo_entidad after insert or update or delete on public.tipo_entidad
  for each row execute function public.auditar_cambio('id_tipo');

drop trigger if exists auditar_testimonios on public.testimonios;
create trigger auditar_testimonios after insert or update or delete on public.testimonios
  for each row execute function public.auditar_cambio('id');

drop trigger if exists auditar_configuracion_imagenes on public.configuracion_imagenes;
create trigger auditar_configuracion_imagenes after insert or update or delete on public.configuracion_imagenes
  for each row execute function public.auditar_cambio('id');

-- ---------- auditoria_reporte: IP y autor desde la sesión ----------

create or replace function public.completar_auditoria_reporte()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.ip_usuario := coalesce(new.ip_usuario, public.ip_cliente());
  if auth.uid() is not null then
    new.id_usuario := auth.uid();
  end if;
  new.fecha_accion := coalesce(new.fecha_accion, now());
  return new;
end;
$$;

drop trigger if exists completar_auditoria_reporte on public.auditoria_reporte;
create trigger completar_auditoria_reporte before insert on public.auditoria_reporte
  for each row execute function public.completar_auditoria_reporte();
