set client_encoding = 'UTF8';

-- =====================================================================
-- Faro Visor · 1/3 · Limpieza del esquema heredado
--
-- Quita lo que quedó obsoleto en la plataforma anterior. Solo borra tablas
-- vacías y columnas redundantes; corrige datos mal clasificados.
-- NO toca public.keepalive_cron (la usa la GitHub Action de keepalive).
-- Detalle y motivos: docs/BASE-DE-DATOS.md
-- =====================================================================

-- 1. Tablas creadas para funciones que nunca se construyeron (todas vacías).
--    Solo se eliminan si siguen vacías al aplicar la migración.
do $$
declare
  t text;
  n bigint;
begin
  foreach t in array array['historial_sesion', 'metrica_gestion', 'clasificacion_automatica', 'ubicacion_reporte'] loop
    if to_regclass('public.' || t) is null then
      continue;
    end if;
    execute format('select count(*) from public.%I', t) into n;
    if n = 0 then
      execute format('drop table public.%I', t);
      raise notice 'Tabla % eliminada (estaba vacía)', t;
    else
      raise notice 'Tabla % tiene % filas: se conserva. Revísala a mano.', t, n;
    end if;
  end loop;
end $$;

-- 2. Un solo dato para el tipo de administrador: `rol`.
--    `tipo_admin` repetía lo mismo (y había una cuenta de entidad marcada como
--    "super") y `permisos_paneles` no lo usa la nueva aplicación.
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'usuario' and column_name = 'tipo_admin') then
    update public.usuario set rol = 'admin_super' where rol = 'admin' and tipo_admin = 'super';
  end if;
end $$;

alter table public.usuario
  drop column if exists tipo_admin,
  drop column if exists permisos_paneles;

-- 3. Adjuntos: la plataforma anterior guardaba todo como 'documento'.
update public.adjunto
set tipo = case
  when lower(substring(split_part(url_archivo, '?', 1) from '\.([A-Za-z0-9]+)$')) in ('jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'heif') then 'foto'
  when lower(substring(split_part(url_archivo, '?', 1) from '\.([A-Za-z0-9]+)$')) in ('mp4', 'mov', 'webm', 'm4v') then 'video'
  else 'documento'
end
where url_archivo is not null;

-- 4. Auditoría duplicada: un trigger de la base copiaba en auditoria_reporte
--    cada cambio que la aplicación ya registra (con su razón). Se quita el
--    trigger; los registros antiguos se conservan (la app une los duplicados).
do $$
declare
  r record;
begin
  for r in
    select t.tgname, p.oid::regprocedure as funcion
    from pg_trigger t
    join pg_proc p on p.oid = t.tgfoid
    where t.tgrelid = 'public.reporte'::regclass
      and not t.tgisinternal
      and p.prosrc ilike '%auditoria_reporte%'
  loop
    execute format('drop trigger %I on public.reporte', r.tgname);
    raise notice 'Trigger % eliminado (función %)', r.tgname, r.funcion;
  end loop;
end $$;

-- 5. Relación entidad → usuario que faltaba (la columna guarda el uuid de la cuenta).
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'entidad' and column_name = 'id_usuario' and data_type = 'uuid'
  ) and not exists (
    select 1 from pg_constraint where conname = 'entidad_id_usuario_fkey'
  ) then
    alter table public.entidad
      add constraint entidad_id_usuario_fkey foreign key (id_usuario) references public.usuario (id) on delete set null not valid;
    begin
      alter table public.entidad validate constraint entidad_id_usuario_fkey;
    exception when foreign_key_violation then
      raise notice 'Hay entidades con un usuario que ya no existe: la relación queda sin validar.';
    end;
  end if;
end $$;

-- 6. Índices para las consultas de los paneles y de las políticas RLS.
create index if not exists reporte_id_usuario_idx on public.reporte (id_usuario);
create index if not exists reporte_id_entidad_asignada_idx on public.reporte (id_entidad_asignada);
create index if not exists reporte_fecha_creacion_idx on public.reporte (fecha_creacion desc);
create index if not exists adjunto_id_reporte_idx on public.adjunto (id_reporte);
create index if not exists respuesta_entidad_id_reporte_idx on public.respuesta_entidad (id_reporte);
create index if not exists adjunto_respuesta_id_respuesta_idx on public.adjunto_respuesta (id_respuesta);
create index if not exists calificacion_id_reporte_idx on public.calificacion (id_reporte);
create index if not exists notificaciones_id_usuario_idx on public.notificaciones (id_usuario, leida);
create index if not exists auditoria_reporte_id_reporte_idx on public.auditoria_reporte (id_reporte);
create index if not exists auditoria_reporte_fecha_idx on public.auditoria_reporte (fecha_accion desc);
create index if not exists entidad_id_usuario_idx on public.entidad (id_usuario);
