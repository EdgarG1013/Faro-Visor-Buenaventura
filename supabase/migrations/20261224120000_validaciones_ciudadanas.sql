set client_encoding = 'UTF8';

-- =====================================================================
-- Faro Visor · 5 · Validaciones ciudadanas de reportes
--
-- Otros ciudadanos pueden confirmar un reporte ("yo también lo vi") y sumar
-- sus propias fotos o videos para darle credibilidad. Además, el mapa
-- muestra la descripción y los detalles públicos de cualquier reporte sin
-- revelar quién lo hizo.
--
--  · validacion_reporte: una por ciudadano y reporte; no el propio, ni
--    cerrados ni eliminados.
--  · evidencia_validacion: fotos y videos de la validación, solo desde la
--    carpeta de quien valida.
--  · Al dueño del reporte le llega un aviso con cada confirmación.
--  · puntos_mapa() suma la descripción y el número de confirmaciones.
--  · detalle_publico_reporte(): ficha pública (sin autor ni documentos).
-- Requiere las migraciones 1 a 3.
-- =====================================================================

create table if not exists public.validacion_reporte (
  id_validacion bigint generated always as identity primary key,
  id_reporte bigint not null references public.reporte (id_reporte) on delete cascade,
  id_usuario uuid not null references auth.users (id) on delete cascade,
  comentario text check (char_length(comentario) <= 500),
  fecha timestamptz not null default now(),
  unique (id_reporte, id_usuario)
);
create index if not exists validacion_reporte_reporte_idx on public.validacion_reporte (id_reporte);

create table if not exists public.evidencia_validacion (
  id_evidencia bigint generated always as identity primary key,
  id_validacion bigint not null references public.validacion_reporte (id_validacion) on delete cascade,
  url_archivo text not null,
  tipo text not null check (tipo in ('foto', 'video')),
  fecha_subida timestamptz not null default now()
);
create index if not exists evidencia_validacion_validacion_idx on public.evidencia_validacion (id_validacion);

comment on table public.validacion_reporte is 'Confirmaciones de otros ciudadanos a un reporte (una por persona).';
comment on table public.evidencia_validacion is 'Fotos y videos que suman quienes confirman un reporte.';

-- Puede confirmar: un ciudadano activo, en un reporte ajeno, abierto y no eliminado.
create or replace function public.puede_validar(p_id_reporte bigint)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce(public.rol_actual() = 'ciudadano', false)
    and exists (
      select 1 from public.reporte r
      where r.id_reporte = p_id_reporte
        and coalesce(r.eliminado, false) = false
        and r.estado not in ('cerrado', 'cerrado y aprobado')
        and r.id_usuario is distinct from auth.uid()
    )
$$;

alter table public.validacion_reporte enable row level security;
alter table public.evidencia_validacion enable row level security;

drop policy if exists "validacion: leer" on public.validacion_reporte;
create policy "validacion: leer" on public.validacion_reporte for select to authenticated
using (
  id_usuario = auth.uid()
  or public.es_admin()
  or exists (
    select 1 from public.reporte r
    where r.id_reporte = validacion_reporte.id_reporte
      and (r.id_usuario = auth.uid() or r.id_entidad_asignada = public.entidad_actual())
  )
);

drop policy if exists "validacion: confirmar" on public.validacion_reporte;
create policy "validacion: confirmar" on public.validacion_reporte for insert to authenticated
with check (id_usuario = auth.uid() and public.puede_validar(id_reporte));

drop policy if exists "validacion: retirar la propia" on public.validacion_reporte;
create policy "validacion: retirar la propia" on public.validacion_reporte for delete to authenticated
using (id_usuario = auth.uid());

drop policy if exists "evidencia de validacion: leer" on public.evidencia_validacion;
create policy "evidencia de validacion: leer" on public.evidencia_validacion for select to authenticated
using (exists (select 1 from public.validacion_reporte v where v.id_validacion = evidencia_validacion.id_validacion));

drop policy if exists "evidencia de validacion: agregar a la propia" on public.evidencia_validacion;
create policy "evidencia de validacion: agregar a la propia" on public.evidencia_validacion for insert to authenticated
with check (
  exists (select 1 from public.validacion_reporte v where v.id_validacion = evidencia_validacion.id_validacion and v.id_usuario = auth.uid())
  and url_archivo like '%/object/public/resportes-multimedia/' || auth.uid()::text || '/%'
);

drop policy if exists "evidencia de validacion: quitar la propia" on public.evidencia_validacion;
create policy "evidencia de validacion: quitar la propia" on public.evidencia_validacion for delete to authenticated
using (exists (select 1 from public.validacion_reporte v where v.id_validacion = evidencia_validacion.id_validacion and v.id_usuario = auth.uid()));

-- Aviso al dueño del reporte con cada confirmación
create or replace function public.avisar_validacion()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_reporte record;
  v_total bigint;
begin
  select r.id_usuario, r.titulo into v_reporte from public.reporte r where r.id_reporte = new.id_reporte;
  if v_reporte.id_usuario is null then
    return null;
  end if;
  select count(*) into v_total from public.validacion_reporte where id_reporte = new.id_reporte;
  insert into public.notificaciones (id_usuario, id_reporte, tipo, titulo, mensaje, leida)
  values (
    v_reporte.id_usuario,
    new.id_reporte,
    'mensaje_sistema',
    'Un vecino confirmó tu reporte',
    format('Otra persona confirmó "%s"%s', coalesce(v_reporte.titulo, 'tu reporte'), case when v_total > 1 then format('. Ya son %s confirmaciones.', v_total) else '.' end),
    false
  );
  return null;
end;
$$;

drop trigger if exists avisar_validacion on public.validacion_reporte;
create trigger avisar_validacion after insert on public.validacion_reporte
  for each row execute function public.avisar_validacion();

-- Mapa: ahora con descripción y número de confirmaciones (cambia el tipo de retorno)
drop function if exists public.puntos_mapa();
create function public.puntos_mapa()
returns table (
  id_reporte bigint,
  titulo text,
  descripcion text,
  categoria text,
  estado text,
  ubicacion_lat double precision,
  ubicacion_lng double precision,
  fecha_creacion timestamptz,
  id_entidad_asignada bigint,
  propio boolean,
  validaciones bigint
)
language sql stable security definer
set search_path = ''
as $$
  select r.id_reporte, r.titulo, left(r.descripcion, 280), r.categoria, r.estado, r.ubicacion_lat, r.ubicacion_lng, r.fecha_creacion,
         r.id_entidad_asignada, coalesce(r.id_usuario = auth.uid(), false),
         (select count(*) from public.validacion_reporte v where v.id_reporte = r.id_reporte)
  from public.reporte r
  where coalesce(r.eliminado, false) = false
    and r.ubicacion_lat is not null
    and r.ubicacion_lng is not null
  order by r.fecha_creacion desc
  limit 1000
$$;
grant execute on function public.puntos_mapa() to anon, authenticated;

-- Ficha pública de un reporte: sin datos del autor y sin documentos (solo fotos y videos)
create or replace function public.detalle_publico_reporte(p_id_reporte bigint)
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id_reporte', r.id_reporte,
    'titulo', r.titulo,
    'descripcion', r.descripcion,
    'categoria', r.categoria,
    'estado', r.estado,
    'prioridad', r.prioridad,
    'direccion', r.direccion,
    'ubicacion_lat', r.ubicacion_lat,
    'ubicacion_lng', r.ubicacion_lng,
    'fecha_creacion', r.fecha_creacion,
    'entidad', e.nombre_entidad,
    'propio', coalesce(r.id_usuario = auth.uid(), false),
    'foto_evidencia', r.foto_evidencia,
    'evidencias', coalesce((
      select jsonb_agg(jsonb_build_object('url', a.url_archivo, 'tipo', a.tipo) order by a.id_adjunto)
      from public.adjunto a where a.id_reporte = r.id_reporte and a.tipo in ('foto', 'video')
    ), '[]'::jsonb),
    'validaciones', (select count(*) from public.validacion_reporte v where v.id_reporte = r.id_reporte),
    'mi_validacion', (
      select jsonb_build_object('id_validacion', v.id_validacion, 'fecha', v.fecha, 'comentario', v.comentario)
      from public.validacion_reporte v where v.id_reporte = r.id_reporte and v.id_usuario = auth.uid()
    ),
    'puede_validar', public.puede_validar(r.id_reporte),
    'comunidad', coalesce((
      select jsonb_agg(c order by c->>'fecha' desc)
      from (
        select jsonb_build_object(
          'fecha', v.fecha,
          'comentario', v.comentario,
          'propia', v.id_usuario = auth.uid(),
          'evidencias', coalesce((
            select jsonb_agg(jsonb_build_object('url', ev.url_archivo, 'tipo', ev.tipo) order by ev.id_evidencia)
            from public.evidencia_validacion ev where ev.id_validacion = v.id_validacion
          ), '[]'::jsonb)
        ) as c
        from public.validacion_reporte v
        where v.id_reporte = r.id_reporte
        order by v.fecha desc
        limit 30
      ) as ultimas
    ), '[]'::jsonb)
  )
  from public.reporte r
  left join public.entidad e on e.id_entidad = r.id_entidad_asignada
  where r.id_reporte = p_id_reporte
    and coalesce(r.eliminado, false) = false
$$;
revoke execute on function public.detalle_publico_reporte(bigint) from public, anon;
grant execute on function public.detalle_publico_reporte(bigint) to authenticated;
