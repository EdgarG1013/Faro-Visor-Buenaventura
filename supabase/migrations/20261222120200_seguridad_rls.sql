set client_encoding = 'UTF8';

-- =====================================================================
-- Faro Visor · 3/3 · Seguridad: políticas RLS reales
--
-- Antes: sin sesión se podían leer usuarios (correos y teléfonos),
-- reportes, notificaciones y toda la auditoría. Aquí se quitan TODAS las
-- políticas existentes de las tablas de la aplicación y se crean de nuevo por
-- rol. Además, triggers que impiden que alguien se cambie el rol o modifique
-- campos de un reporte que no le corresponden (RLS decide qué filas, no qué
-- columnas).
--
-- NO toca public.keepalive_cron.
-- Requiere 20261222120100_auditoria_y_accesos.sql (funciones de rol).
-- =====================================================================

-- ---------- 1. Quitar las políticas actuales ----------

do $$
declare
  r record;
begin
  for r in
    select tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'usuario', 'reporte', 'adjunto', 'adjunto_respuesta', 'respuesta_entidad', 'calificacion',
        'notificaciones', 'auditoria_reporte', 'entidad', 'tipo_entidad', 'testimonios',
        'configuracion_imagenes', 'registro_acceso', 'auditoria_cambios'
      )
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

alter table public.usuario enable row level security;
alter table public.reporte enable row level security;
alter table public.adjunto enable row level security;
alter table public.adjunto_respuesta enable row level security;
alter table public.respuesta_entidad enable row level security;
alter table public.calificacion enable row level security;
alter table public.notificaciones enable row level security;
alter table public.auditoria_reporte enable row level security;
alter table public.entidad enable row level security;
alter table public.tipo_entidad enable row level security;
alter table public.testimonios enable row level security;
alter table public.configuracion_imagenes enable row level security;
alter table public.registro_acceso enable row level security;
alter table public.auditoria_cambios enable row level security;

-- ---------- 2. usuario ----------
-- Cada quien ve su perfil; la administración ve todos; cualquier sesión ve al
-- personal (nombres de quien responde o cambia un caso); la entidad ve a los
-- ciudadanos de sus casos asignados.

create policy "usuario: leer" on public.usuario for select to authenticated
using (
  id = auth.uid()
  or public.es_admin()
  or rol in ('entidad', 'admin', 'admin_super')
  or exists (
    select 1 from public.reporte r
    where r.id_usuario = usuario.id and r.id_entidad_asignada = public.entidad_actual()
  )
);

create policy "usuario: crear el propio (o superadmin)" on public.usuario for insert to authenticated
with check (id = auth.uid() or public.es_superadmin());

create policy "usuario: editar el propio (o superadmin)" on public.usuario for update to authenticated
using (id = auth.uid() or public.es_superadmin())
with check (id = auth.uid() or public.es_superadmin());

-- Nadie, salvo el superadministrador, decide su rol ni el estado de su cuenta.
create or replace function public.proteger_usuario()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  -- Sin sesión: SQL del panel de Supabase o service role
  if auth.uid() is null or public.es_superadmin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.rol := 'ciudadano';
    new.estado_cuenta := 'activo';
    return new;
  end if;
  if new.rol is distinct from old.rol
     or new.estado_cuenta is distinct from old.estado_cuenta
     or new.id is distinct from old.id
     or new.fecha_registro is distinct from old.fecha_registro then
    raise exception 'Solo el superadministrador puede cambiar el rol o el estado de una cuenta.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists proteger_usuario on public.usuario;
create trigger proteger_usuario before insert or update on public.usuario
  for each row execute function public.proteger_usuario();

-- ---------- 3. reporte ----------
-- El ciudadano ve los suyos; la entidad, los asignados; la administración, todos.
-- El mapa de toda la ciudad usa la función puntos_mapa() (sin datos del autor).

create policy "reporte: leer" on public.reporte for select to authenticated
using (id_usuario = auth.uid() or public.es_admin() or id_entidad_asignada = public.entidad_actual());

create policy "reporte: crear el propio" on public.reporte for insert to authenticated
with check (id_usuario = auth.uid() or public.es_admin());

create policy "reporte: editar" on public.reporte for update to authenticated
using (id_usuario = auth.uid() or public.es_admin() or id_entidad_asignada = public.entidad_actual())
with check (id_usuario = auth.uid() or public.es_admin() or id_entidad_asignada = public.entidad_actual());

create policy "reporte: borrar (superadmin)" on public.reporte for delete to authenticated
using (public.es_superadmin());

-- Qué columnas puede cambiar cada quien:
--  · administración: todo.
--  · entidad asignada: estado (en revisión, en proceso, cerrado), cierre y observaciones.
--  · ciudadano dueño: contenido mientras esté registrado o en revisión; eliminarlo
--    (lógico) si está registrado; reabrirlo si está cerrado.
create or replace function public.proteger_reporte()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_cambiados text[];
  v_permitidos text[] := array[]::text[];
  v_entidad bigint;
begin
  if auth.uid() is null or public.es_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.estado := 'registrado';
    new.prioridad := 'media';
    new.id_entidad_asignada := null;
    new.nota_admin := null;
    new.fecha_cierre := null;
    new.observaciones_cierre := null;
    new.eliminado := false;
    new.fecha_eliminacion := null;
    return new;
  end if;

  select coalesce(array_agg(n.key), array[]::text[]) into v_cambiados
  from jsonb_each(to_jsonb(new)) as n
  where n.value is distinct from (to_jsonb(old) -> n.key);

  if cardinality(v_cambiados) = 0 then
    return new;
  end if;

  v_entidad := public.entidad_actual();

  if v_entidad is not null and old.id_entidad_asignada = v_entidad then
    v_permitidos := array['estado', 'fecha_cierre', 'observaciones_cierre', 'ultima_modificacion'];
    if 'estado' = any (v_cambiados)
       and (old.estado = 'cerrado y aprobado' or new.estado not in ('en revisión', 'en proceso', 'cerrado')) then
      raise exception 'La entidad solo puede poner el caso en revisión, en proceso o cerrado.' using errcode = '42501';
    end if;
  elsif old.id_usuario = auth.uid() then
    if old.estado in ('registrado', 'en revisión') then
      v_permitidos := v_permitidos || array['titulo', 'descripcion', 'categoria', 'direccion', 'ubicacion_lat', 'ubicacion_lng', 'foto_evidencia', 'ultima_modificacion'];
    end if;
    if old.estado = 'registrado' and new.eliminado is true then
      v_permitidos := v_permitidos || array['eliminado', 'fecha_eliminacion'];
    end if;
    if old.estado = 'cerrado' and new.estado = 'en revisión' then
      v_permitidos := v_permitidos || array['estado', 'fecha_cierre', 'ultima_modificacion'];
    end if;
  end if;

  if not (v_cambiados <@ v_permitidos) then
    raise exception 'No tienes permiso para cambiar: %', array_to_string(array(select unnest(v_cambiados) except select unnest(v_permitidos)), ', ')
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists proteger_reporte on public.reporte;
create trigger proteger_reporte before insert or update on public.reporte
  for each row execute function public.proteger_reporte();

-- Puntos del mapa de la ciudad: sin autor (solo si es propio), sin eliminados.
-- (drop: la migración 5 cambia sus columnas y así esta se puede volver a aplicar)
drop function if exists public.puntos_mapa();
create function public.puntos_mapa()
returns table (
  id_reporte bigint,
  titulo text,
  categoria text,
  estado text,
  ubicacion_lat double precision,
  ubicacion_lng double precision,
  fecha_creacion timestamptz,
  id_entidad_asignada bigint,
  propio boolean
)
language sql stable security definer
set search_path = ''
as $$
  select r.id_reporte, r.titulo, r.categoria, r.estado, r.ubicacion_lat, r.ubicacion_lng, r.fecha_creacion,
         r.id_entidad_asignada, coalesce(r.id_usuario = auth.uid(), false)
  from public.reporte r
  where coalesce(r.eliminado, false) = false
    and r.ubicacion_lat is not null
    and r.ubicacion_lng is not null
  order by r.fecha_creacion desc
  limit 1000
$$;
grant execute on function public.puntos_mapa() to anon, authenticated;

-- ---------- 4. Lo que cuelga de un reporte ----------
-- Se ve si se ve el reporte (las subconsultas aplican la política de reporte).

create policy "adjunto: leer" on public.adjunto for select to authenticated
using (exists (select 1 from public.reporte r where r.id_reporte = adjunto.id_reporte));

create policy "adjunto: agregar (dueño o administración)" on public.adjunto for insert to authenticated
with check (exists (
  select 1 from public.reporte r
  where r.id_reporte = adjunto.id_reporte and (r.id_usuario = auth.uid() or public.es_admin())
));

create policy "adjunto: quitar (dueño o administración)" on public.adjunto for delete to authenticated
using (exists (
  select 1 from public.reporte r
  where r.id_reporte = adjunto.id_reporte and (r.id_usuario = auth.uid() or public.es_admin())
));

create policy "respuesta: leer" on public.respuesta_entidad for select to authenticated
using (exists (select 1 from public.reporte r where r.id_reporte = respuesta_entidad.id_reporte));

-- Responden la entidad asignada y la administración; el ciudadano dueño, para pedir reapertura.
create policy "respuesta: escribir" on public.respuesta_entidad for insert to authenticated
with check (
  id_usuario_responde = auth.uid()
  and exists (
    select 1 from public.reporte r
    where r.id_reporte = respuesta_entidad.id_reporte
      and (public.es_admin() or r.id_entidad_asignada = public.entidad_actual() or r.id_usuario = auth.uid())
  )
);

create policy "respuesta: completar la propia" on public.respuesta_entidad for update to authenticated
using (id_usuario_responde = auth.uid())
with check (id_usuario_responde = auth.uid());

create policy "adjunto de respuesta: leer" on public.adjunto_respuesta for select to authenticated
using (exists (select 1 from public.respuesta_entidad re where re.id_respuesta = adjunto_respuesta.id_respuesta));

create policy "adjunto de respuesta: agregar a la propia" on public.adjunto_respuesta for insert to authenticated
with check (exists (
  select 1 from public.respuesta_entidad re
  where re.id_respuesta = adjunto_respuesta.id_respuesta and re.id_usuario_responde = auth.uid()
));

create policy "calificacion: leer" on public.calificacion for select to authenticated
using (exists (select 1 from public.reporte r where r.id_reporte = calificacion.id_reporte));

create policy "calificacion: calificar el propio" on public.calificacion for insert to authenticated
with check (
  id_usuario = auth.uid()
  and exists (select 1 from public.reporte r where r.id_reporte = calificacion.id_reporte and r.id_usuario = auth.uid())
);

create policy "auditoria de reporte: leer" on public.auditoria_reporte for select to authenticated
using (public.es_admin() or exists (select 1 from public.reporte r where r.id_reporte = auditoria_reporte.id_reporte));

-- El autor lo pone la base (trigger completar_auditoria_reporte).
create policy "auditoria de reporte: registrar" on public.auditoria_reporte for insert to authenticated
with check (exists (select 1 from public.reporte r where r.id_reporte = auditoria_reporte.id_reporte));

-- ---------- 5. notificaciones ----------

create policy "notificaciones: leer las propias" on public.notificaciones for select to authenticated
using (id_usuario = auth.uid());

create policy "notificaciones: marcar las propias" on public.notificaciones for update to authenticated
using (id_usuario = auth.uid())
with check (id_usuario = auth.uid());

create policy "notificaciones: borrar las propias" on public.notificaciones for delete to authenticated
using (id_usuario = auth.uid());

-- Se avisa: a uno mismo; la administración, a cualquiera; la entidad, al dueño
-- de un caso asignado; el ciudadano, a la entidad de su caso (reapertura).
create policy "notificaciones: avisar" on public.notificaciones for insert to authenticated
with check (
  id_usuario = auth.uid()
  or public.es_admin()
  or exists (
    select 1 from public.reporte r
    where r.id_reporte = notificaciones.id_reporte
      and r.id_entidad_asignada = public.entidad_actual()
      and r.id_usuario = notificaciones.id_usuario
  )
  or exists (
    select 1 from public.reporte r
    join public.entidad e on e.id_entidad = r.id_entidad_asignada
    where r.id_reporte = notificaciones.id_reporte
      and r.id_usuario = auth.uid()
      and e.id_usuario::text = notificaciones.id_usuario::text
  )
);

-- ---------- 6. Catálogos y contenido del sitio ----------

create policy "entidad: leer" on public.entidad for select to authenticated using (true);
create policy "entidad: gestionar (superadmin)" on public.entidad for all to authenticated
using (public.es_superadmin()) with check (public.es_superadmin());

create policy "tipo de entidad: leer" on public.tipo_entidad for select to authenticated using (true);
create policy "tipo de entidad: gestionar (superadmin)" on public.tipo_entidad for all to authenticated
using (public.es_superadmin()) with check (public.es_superadmin());

-- La landing (sin sesión) muestra los testimonios publicados y las fotos activas.
create policy "testimonios: leer publicados" on public.testimonios for select to anon, authenticated
using (activo is true or public.es_superadmin());
create policy "testimonios: enviar (queda por revisar)" on public.testimonios for insert to authenticated
with check (activo is not true or public.es_superadmin());
create policy "testimonios: moderar (superadmin)" on public.testimonios for update to authenticated
using (public.es_superadmin()) with check (public.es_superadmin());
create policy "testimonios: eliminar (superadmin)" on public.testimonios for delete to authenticated
using (public.es_superadmin());

create policy "imagenes: leer activas" on public.configuracion_imagenes for select to anon, authenticated
using (activo is true or public.es_superadmin());
create policy "imagenes: gestionar (superadmin)" on public.configuracion_imagenes for all to authenticated
using (public.es_superadmin()) with check (public.es_superadmin());

-- ---------- 7. Auditoría y accesos: solo el superadministrador ----------
-- Se escriben con funciones de la base (security definer), nunca desde el navegador.

create policy "registro de accesos: superadmin" on public.registro_acceso for select to authenticated
using (public.es_superadmin());
create policy "auditoria de cambios: superadmin" on public.auditoria_cambios for select to authenticated
using (public.es_superadmin());

-- ---------- 8. Archivos (bucket resportes-multimedia) ----------
-- Lectura pública (las URLs ya son públicas); cada cuenta sube y borra en su
-- propia carpeta (<id de usuario>/...); el superadministrador puede borrar
-- cualquiera (imágenes del sitio).

do $$
declare
  r record;
begin
  for r in
    select policyname
    from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and (coalesce(qual, '') || coalesce(with_check, '')) ilike '%resportes-multimedia%'
  loop
    execute format('drop policy %I on storage.objects', r.policyname);
  end loop;
end $$;

create policy "Faro Visor: ver archivos" on storage.objects for select to anon, authenticated
using (bucket_id = 'resportes-multimedia');

create policy "Faro Visor: subir a la carpeta propia" on storage.objects for insert to authenticated
with check (bucket_id = 'resportes-multimedia' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Faro Visor: borrar de la carpeta propia" on storage.objects for delete to authenticated
using (
  bucket_id = 'resportes-multimedia'
  and ((storage.foldername(name))[1] = auth.uid()::text or public.es_superadmin())
);
