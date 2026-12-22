-- Copia del esquema real (columnas leídas del API), con las políticas permisivas de hoy
create table public.usuario (id uuid primary key references auth.users(id), nombre text, apellido text,
  rol text check (rol in ('ciudadano','entidad','admin','admin_super')), fecha_registro timestamptz default now(),
  estado_cuenta text check (estado_cuenta in ('activo','inactivo')), telefono text, direccion text, fecha_ultimo_acceso timestamptz,
  correo text, foto_perfil text, verificado_email boolean, tipo_admin text check (tipo_admin in ('super','normal')), permisos_paneles text[]);
create table public.entidad (id_entidad bigint generated always as identity primary key, nombre_entidad text, tipo_entidad text not null,
  correo_contacto text, telefono_contacto text, direccion_oficina text, estado text check (estado in ('activo','inactivo')), categorias_asignadas jsonb default '[]', id_usuario uuid);
create table public.tipo_entidad (id_tipo integer generated always as identity primary key, nombre_tipo text not null, descripcion text, activo boolean not null, fecha_creacion timestamptz not null default now());
create table public.reporte (id_reporte bigint generated always as identity primary key, id_usuario uuid references public.usuario(id), id_entidad_asignada bigint references public.entidad(id_entidad),
  titulo text, descripcion text, categoria text, fecha_creacion timestamptz default now(),
  estado text check (estado in ('registrado','en revisión','en proceso','cerrado','cerrado y aprobado')), prioridad text check (prioridad in ('baja','media','alta')),
  ubicacion_lat double precision, ubicacion_lng double precision, direccion text, foto_evidencia text, fecha_cierre timestamptz, observaciones_cierre text,
  eliminado boolean, fecha_eliminacion timestamptz, ultima_modificacion timestamptz, nota_admin text);
create table public.adjunto (id_adjunto bigint generated always as identity primary key, id_reporte bigint references public.reporte(id_reporte),
  tipo text check (tipo in ('foto','documento','video')), url_archivo text, fecha_subida timestamptz default now());
create table public.respuesta_entidad (id_respuesta bigint generated always as identity primary key, id_reporte bigint references public.reporte(id_reporte),
  id_usuario_responde uuid references public.usuario(id), mensaje text, fecha_respuesta timestamptz default now(), adjunto text);
create table public.adjunto_respuesta (id_adjunto_respuesta bigint generated always as identity primary key, id_respuesta bigint references public.respuesta_entidad(id_respuesta), url_archivo text, tipo text, fecha_subida timestamptz default now());
create table public.calificacion (id_calificacion bigint generated always as identity primary key, id_reporte bigint references public.reporte(id_reporte), id_usuario uuid references public.usuario(id),
  puntuacion integer check (puntuacion between 1 and 5), comentario text, fecha_calificacion timestamptz default now());
create table public.notificaciones (id_notificacion serial primary key, id_usuario uuid not null references auth.users(id), id_reporte integer references public.reporte(id_reporte),
  tipo varchar not null check (tipo in ('cambio_estado','nueva_respuesta','asignacion','mensaje_sistema')), titulo varchar not null, mensaje text not null, leida boolean default false,
  fecha_creacion timestamptz default now(), fecha_leida timestamptz);
create table public.auditoria_reporte (id_auditoria serial primary key, id_reporte integer not null, id_usuario uuid not null references auth.users(id),
  accion varchar not null check (accion in ('crear','editar','eliminar')), campos_modificados jsonb, valores_anteriores jsonb, valores_nuevos jsonb, razon text, ip_usuario varchar, fecha_accion timestamptz default now());
create table public.testimonios (id uuid primary key default uuid_generate_v4(), nombre_ciudadano text not null, cargo_ocupacion text, foto_url text, contenido_testimonio text not null,
  puntuacion integer, caso_id text, fecha_creacion timestamptz default now(), activo boolean default true, orden integer default 0);
create table public.configuracion_imagenes (id uuid primary key default uuid_generate_v4(), tipo text not null, url_imagen text not null, orden integer default 0, activo boolean default true,
  fecha_creacion timestamptz default now(), fecha_actualizacion timestamptz default now());
-- Obsoletas
create table public.historial_sesion (id_sesion bigint generated always as identity primary key, id_usuario uuid references public.usuario(id), fecha_inicio timestamptz default now(), ip_acceso text);
create table public.metrica_gestion (id_metrica bigint generated always as identity primary key, id_entidad bigint references public.entidad(id_entidad), periodo text);
create table public.clasificacion_automatica (id_clasificacion bigint generated always as identity primary key, id_reporte bigint references public.reporte(id_reporte));
create table public.ubicacion_reporte (id_ubicacion bigint generated always as identity primary key, id_reporte bigint references public.reporte(id_reporte));
create table public.keepalive_cron (id uuid primary key default gen_random_uuid(), action_type text not null, executed_at timestamptz default now());
alter table public.keepalive_cron enable row level security;
create policy "Allow anonymous all operations on keepalive_cron" on public.keepalive_cron for all using (true) with check (true);

-- Situación actual: todo abierto
do $$ declare t text; begin
  foreach t in array array['usuario','entidad','tipo_entidad','reporte','adjunto','respuesta_entidad','adjunto_respuesta','calificacion','notificaciones','auditoria_reporte','testimonios','configuracion_imagenes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "permitir todo" on public.%I for all using (true) with check (true)', t);
  end loop; end $$;
create policy "acceso total multimedia" on storage.objects for all using (bucket_id = 'resportes-multimedia') with check (bucket_id = 'resportes-multimedia');

-- Trigger de auditoría que duplicaba lo de la aplicación
create function public.registrar_auditoria_reporte() returns trigger language plpgsql as $$
begin
  insert into public.auditoria_reporte (id_reporte, id_usuario, accion, valores_anteriores, valores_nuevos)
  values (new.id_reporte, coalesce(auth.uid(), new.id_usuario), 'editar', to_jsonb(old), to_jsonb(new));
  return new;
end $$;
create trigger trigger_auditoria_reporte after update on public.reporte for each row execute function public.registrar_auditoria_reporte();
