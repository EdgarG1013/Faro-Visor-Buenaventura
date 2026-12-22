-- =====================================================================
-- Faro Visor · Diagnóstico de la base (SOLO LECTURA, no cambia nada)
-- Córrelo en el editor SQL de Supabase ANTES de aplicar las migraciones y
-- guarda el resultado: muestra lo que hay hoy y lo que las migraciones van
-- a quitar o reemplazar.
-- =====================================================================

-- 1. Tablas de public: filas aproximadas y si tienen RLS
select c.relname as tabla, c.reltuples::bigint as filas_aprox, c.relrowsecurity as rls_activo
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by 1;

-- 2. Políticas actuales (las de las tablas de la app se reemplazan todas)
select tablename as tabla, policyname as politica, cmd as operacion, roles, qual as condicion, with_check
from pg_policies where schemaname = 'public'
order by 1, 2;

-- 3. Políticas del almacenamiento (solo se reemplazan las del bucket resportes-multimedia;
--    si aparece alguna amplia como "using (true)" sin bucket, hay que quitarla a mano)
select policyname as politica, cmd as operacion, roles, qual as condicion, with_check
from pg_policies where schemaname = 'storage' and tablename = 'objects'
order by 1;

-- 4. Triggers propios (la migración 1 quita el que duplicaba la auditoría de reporte)
select event_object_table as tabla, trigger_name as trigger_, action_timing as momento, string_agg(event_manipulation, ', ') as eventos, action_statement as accion
from information_schema.triggers
where trigger_schema = 'public'
group by 1, 2, 3, 5
order by 1, 2;

-- 5. Funciones propias de public (restos de la plantilla vieja aparecen aquí)
select p.proname as funcion, pg_get_function_identity_arguments(p.oid) as argumentos, p.prosecdef as security_definer
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
order by 1;

-- 6. Tipo real de entidad.id_usuario (la migración agrega la relación si es uuid)
select table_name, column_name, data_type
from information_schema.columns
where table_schema = 'public' and table_name = 'entidad' and column_name = 'id_usuario';

-- 7. ¿Guarda Supabase la auditoría de autenticación? (otra fuente de IPs de inicio de sesión)
select count(*) as registros_auth, max(created_at) as ultimo from auth.audit_log_entries;
