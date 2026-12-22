\set QUIET on
create schema if not exists prueba;
grant usage on schema prueba to anon, authenticated;
create or replace function prueba.esperar(nombre text, condicion boolean) returns void language plpgsql as $$
begin
  if coalesce(condicion, false) then raise notice 'OK    | %', nombre; else raise notice 'FALLA | %', nombre; end if;
end $$;
create or replace function prueba.falla(sql text) returns boolean language plpgsql as $$
begin execute sql; return false; exception when others then return true; end $$;
create or replace function prueba.filas(sql text) returns int language plpgsql as $$
declare n int; begin execute sql; get diagnostics n = row_count; return n; exception when others then return -1; end $$;
grant execute on all functions in schema prueba to anon, authenticated;

-- ================= sin sesión =================
begin; set local role anon;
select prueba.esperar('anon: no lee usuarios', (select count(*) from usuario) = 0);
select prueba.esperar('anon: no lee reportes', (select count(*) from reporte) = 0);
select prueba.esperar('anon: no lee notificaciones', (select count(*) from notificaciones) = 0);
select prueba.esperar('anon: no lee auditoría', (select count(*) from auditoria_reporte) = 0);
select prueba.esperar('anon: ve 1 testimonio publicado (no el pendiente)', (select count(*) from testimonios) = 1);
select prueba.esperar('anon: ve 1 imagen activa', (select count(*) from configuracion_imagenes) = 1);
select prueba.esperar('anon: mapa público con 4 puntos', (select count(*) from puntos_mapa()) = 4);
select prueba.esperar('anon: no crea reportes', prueba.falla($$insert into reporte (id_usuario, titulo) values ('40000000-0000-0000-0000-000000000004','x')$$));
select prueba.esperar('anon: no modifica usuarios', prueba.filas($$update usuario set rol='admin_super'$$) <= 0);
select prueba.esperar('anon: keepalive_cron sigue funcionando (crear)', prueba.filas($$insert into keepalive_cron (action_type) values ('ping')$$) = 1);
select prueba.esperar('anon: keepalive_cron sigue funcionando (borrar)', prueba.filas($$delete from keepalive_cron where action_type='ping'$$) = 1);
select prueba.esperar('anon: no registra accesos', prueba.falla($$select registrar_acceso()$$));
rollback;

-- ================= ciudadana Ana =================
begin; set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"40000000-0000-0000-0000-000000000004"}', true);
select set_config('request.headers', '{"cf-connecting-ip":"181.50.1.2","x-forwarded-for":"6.6.6.6"}', true);
select prueba.esperar('ciudadana: ve sus 2 reportes, no los de Beto', (select count(*) from reporte) = 2);
select prueba.esperar('ciudadana: mapa de la ciudad completo (4) con 2 propios', (select count(*) from puntos_mapa()) = 4 and (select count(*) from puntos_mapa() where propio) = 2);
select prueba.esperar('ciudadana: lee su perfil y al personal, no a Beto', (select count(*) from usuario where rol='ciudadano') = 1 and (select count(*) from usuario where rol <> 'ciudadano') = 4);
select prueba.esperar('ciudadana: edita su nombre', prueba.filas($$update usuario set nombre='Ana María' where id=auth.uid()$$) = 1);
select prueba.esperar('ciudadana: NO se cambia el rol', prueba.falla($$update usuario set rol='admin_super' where id=auth.uid()$$));
select prueba.esperar('ciudadana: NO edita a Beto', prueba.filas($$update usuario set nombre='x' where id='50000000-0000-0000-0000-000000000005'$$) = 0);
select prueba.esperar('ciudadana: crea su reporte (queda registrado, prioridad media, sin entidad)',
  prueba.filas($$insert into reporte (id_usuario, titulo, estado, prioridad, id_entidad_asignada) values (auth.uid(), 'nuevo', 'cerrado', 'alta', 1)$$) = 1);
select prueba.esperar('  … y la base corrige estado, prioridad y entidad', exists (select 1 from reporte where titulo='nuevo' and estado='registrado' and prioridad='media' and id_entidad_asignada is null));
select prueba.esperar('ciudadana: NO crea reportes a nombre de otro', prueba.falla($$insert into reporte (id_usuario, titulo) values ('50000000-0000-0000-0000-000000000005','x')$$));
select prueba.esperar('ciudadana: edita su reporte registrado', prueba.filas($$update reporte set titulo='R1 editado', ultima_modificacion=now() where id_reporte=1$$) = 1);
select prueba.esperar('ciudadana: NO cambia la prioridad', prueba.falla($$update reporte set prioridad='alta' where id_reporte=1$$));
select prueba.esperar('ciudadana: NO cierra su propio caso', prueba.falla($$update reporte set estado='cerrado' where id_reporte=1$$));
select prueba.esperar('ciudadana: NO edita el contenido de un caso cerrado', prueba.falla($$update reporte set titulo='x' where id_reporte=2$$));
select prueba.esperar('ciudadana: reabre su caso cerrado', prueba.filas($$update reporte set estado='en revisión', fecha_cierre=null where id_reporte=2$$) = 1);
select prueba.esperar('ciudadana: NO toca reportes de Beto', prueba.filas($$update reporte set titulo='x' where id_reporte=3$$) = 0);
select prueba.esperar('ciudadana: pide reapertura (respuesta propia)', prueba.filas($$insert into respuesta_entidad (id_reporte, id_usuario_responde, mensaje) values (2, auth.uid(), 'Solicitud de reapertura')$$) = 1);
select prueba.esperar('ciudadana: NO responde en casos ajenos', prueba.falla($$insert into respuesta_entidad (id_reporte, id_usuario_responde, mensaje) values (3, auth.uid(), 'x')$$));
select prueba.esperar('ciudadana: avisa a la entidad de su caso', prueba.filas($$insert into notificaciones (id_usuario, id_reporte, tipo, titulo, mensaje) values ('30000000-0000-0000-0000-000000000003', 2, 'cambio_estado', 't', 'm')$$) = 1);
select prueba.esperar('ciudadana: NO envía avisos a otros ciudadanos', prueba.falla($$insert into notificaciones (id_usuario, id_reporte, tipo, titulo, mensaje) values ('50000000-0000-0000-0000-000000000005', 2, 'cambio_estado', 't', 'm')$$));
select prueba.esperar('ciudadana: solo ve sus notificaciones', (select count(*) from notificaciones) = 1);
select prueba.esperar('ciudadana: ve adjuntos de sus casos (2), no los de Beto', (select count(*) from adjunto) = 2);
select prueba.esperar('ciudadana: registra auditoría y el autor/IP salen de la sesión',
  prueba.filas($$insert into auditoria_reporte (id_reporte, id_usuario, accion) values (1, '10000000-0000-0000-0000-000000000001', 'editar')$$) = 1);
select prueba.esperar('  … aunque mande otro autor, queda el de la sesión y su IP', exists (select 1 from auditoria_reporte where id_reporte=1 and id_usuario=auth.uid() and ip_usuario='181.50.1.2'));
select prueba.esperar('ciudadana: califica su caso', prueba.filas($$insert into calificacion (id_reporte, id_usuario, puntuacion) values (2, auth.uid(), 5)$$) = 1);
select prueba.esperar('ciudadana: envía testimonio por revisar', prueba.filas($$insert into testimonios (nombre_ciudadano, contenido_testimonio, activo) values ('Ana','Bien', false)$$) = 1);
select prueba.esperar('ciudadana: NO publica testimonios', prueba.falla($$insert into testimonios (nombre_ciudadano, contenido_testimonio, activo) values ('Ana','Bien', true)$$));
select prueba.esperar('ciudadana: sube a su carpeta', prueba.filas($$insert into storage.objects (bucket_id, name) values ('resportes-multimedia', '40000000-0000-0000-0000-000000000004/foto.jpg')$$) = 1);
select prueba.esperar('ciudadana: NO sube a carpeta ajena', prueba.falla($$insert into storage.objects (bucket_id, name) values ('resportes-multimedia', '50000000-0000-0000-0000-000000000005/foto.jpg')$$));
select prueba.esperar('ciudadana: NO lee registro de accesos ni auditoría de cambios', (select count(*) from registro_acceso) = 0 and (select count(*) from auditoria_cambios) = 0);
select registrar_acceso('inicio_sesion', 'Chrome en Windows'); select registrar_acceso('inicio_sesion', 'Chrome en Windows');
reset role;
select prueba.esperar('accesos: dos llamadas seguidas = 1 registro con la IP real (cf-connecting-ip)', (select count(*) from registro_acceso where id_usuario='40000000-0000-0000-0000-000000000004') = 1 and (select ip from registro_acceso limit 1) = '181.50.1.2');
select prueba.esperar('accesos: actualiza fecha_ultimo_acceso', (select fecha_ultimo_acceso is not null from usuario where id='40000000-0000-0000-0000-000000000004'));
select prueba.esperar('auditoría de cambios: registra el cambio de nombre (no el de último acceso)', (select count(*) from auditoria_cambios where tabla='usuario' and id_usuario='40000000-0000-0000-0000-000000000004') = 1
  and (select cambios ? 'nombre' and not cambios ? 'fecha_ultimo_acceso' from auditoria_cambios where tabla='usuario' limit 1));
rollback;

-- ================= nueva cuenta (primer ingreso) =================
begin; set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"60000000-0000-0000-0000-000000000006"}', true);
select prueba.esperar('registro: crea su perfil; si pide rol admin queda ciudadano',
  prueba.filas($$insert into usuario (id, nombre, rol, estado_cuenta) values (auth.uid(), 'Nuevo', 'admin_super', 'activo')$$) = 1);
select prueba.esperar('  … y queda como ciudadano', (select rol from usuario where id = auth.uid()) = 'ciudadano');
select prueba.esperar('registro: NO crea perfiles de otros', prueba.falla($$insert into usuario (id, nombre) values ('80000000-0000-0000-0000-000000000008', 'x')$$));
rollback;

-- ================= entidad (Invias) =================
begin; set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-0000-0000-000000000003"}', true);
select prueba.esperar('entidad: ve sus 2 casos asignados', (select count(*) from reporte) = 2);
select prueba.esperar('entidad: ve a los ciudadanos de sus casos (Ana y Beto)', (select count(*) from usuario where rol='ciudadano') = 2);
select prueba.esperar('entidad: pone un caso en proceso', prueba.filas($$update reporte set estado='cerrado', fecha_cierre=now(), ultima_modificacion=now() where id_reporte=3$$) = 1);
select prueba.esperar('entidad: NO cambia prioridad', prueba.falla($$update reporte set prioridad='baja' where id_reporte=3$$));
select prueba.esperar('entidad: NO se reasigna/desasigna casos', prueba.falla($$update reporte set id_entidad_asignada=null where id_reporte=3$$));
select prueba.esperar('entidad: NO aprueba cierres', prueba.falla($$update reporte set estado='cerrado y aprobado' where id_reporte=2$$));
select prueba.esperar('entidad: responde en su caso', prueba.filas($$insert into respuesta_entidad (id_reporte, id_usuario_responde, mensaje) values (3, auth.uid(), 'Vamos')$$) = 1);
select prueba.esperar('entidad: agrega archivo a su respuesta', prueba.filas($$insert into adjunto_respuesta (id_respuesta, url_archivo, tipo) values ((select max(id_respuesta) from respuesta_entidad), 'u', 'foto')$$) = 1);
select prueba.esperar('entidad: NO responde casos sin asignar', prueba.falla($$insert into respuesta_entidad (id_reporte, id_usuario_responde, mensaje) values (4, auth.uid(), 'x')$$));
select prueba.esperar('entidad: avisa al dueño de su caso', prueba.filas($$insert into notificaciones (id_usuario, id_reporte, tipo, titulo, mensaje) values ('50000000-0000-0000-0000-000000000005', 3, 'nueva_respuesta', 't', 'm')$$) = 1);
select prueba.esperar('entidad: NO edita entidades', prueba.filas($$update entidad set nombre_entidad='x'$$) = 0);
rollback;

-- ================= administrador =================
begin; set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"20000000-0000-0000-0000-000000000002"}', true);
select prueba.esperar('admin: ve todos los reportes y usuarios', (select count(*) from reporte) = 4 and (select count(*) from usuario) = 6);
select prueba.esperar('admin: asigna entidad y prioridad', prueba.filas($$update reporte set id_entidad_asignada=1, prioridad='alta', nota_admin='ok' where id_reporte=4$$) = 1);
select prueba.esperar('admin: avisa a cualquiera', prueba.filas($$insert into notificaciones (id_usuario, id_reporte, tipo, titulo, mensaje) values ('50000000-0000-0000-0000-000000000005', 4, 'asignacion', 't', 'm')$$) = 1);
select prueba.esperar('admin: NO cambia roles', prueba.falla($$update usuario set rol='admin_super' where id=auth.uid()$$));
select prueba.esperar('admin: NO gestiona entidades', prueba.falla($$insert into entidad (nombre_entidad, tipo_entidad) values ('x','y')$$));
select prueba.esperar('admin: NO ve accesos', (select count(*) from registro_acceso) = 0);
rollback;

-- ================= administrador inactivo =================
begin; set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"70000000-0000-0000-0000-000000000007"}', true);
select prueba.esperar('admin inactivo: pierde los permisos (no ve reportes)', (select count(*) from reporte) = 0);
rollback;

-- ================= superadministrador =================
begin; set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000001"}', true);
select set_config('request.headers', '{"x-forwarded-for":"190.25.3.4, 10.0.0.1"}', true);
select prueba.esperar('super: crea el perfil de un administrador nuevo', prueba.filas($$insert into usuario (id, nombre, rol, estado_cuenta) values ('80000000-0000-0000-0000-000000000008', 'Nuevo admin', 'admin', 'activo')$$) = 1);
select prueba.esperar('  … con el rol de administrador', (select rol from usuario where id='80000000-0000-0000-0000-000000000008') = 'admin');
select prueba.esperar('super: cambia roles y estado de cuenta', prueba.filas($$update usuario set rol='admin_super', estado_cuenta='inactivo' where id='20000000-0000-0000-0000-000000000002'$$) = 1);
select prueba.esperar('super: gestiona entidades', prueba.filas($$update entidad set nombre_entidad='Invias S.A.' where id_entidad=1$$) = 1);
select prueba.esperar('super: modera testimonios', (select count(*) from testimonios) = 2 and prueba.filas($$update testimonios set activo=true where not activo$$) = 1);
select prueba.esperar('super: gestiona imágenes', prueba.filas($$update configuracion_imagenes set activo=false$$) = 2);
select prueba.esperar('super: borra archivos de otros (imágenes del sitio)', prueba.filas($$insert into storage.objects (bucket_id, name) values ('resportes-multimedia', '10000000-0000-0000-0000-000000000001/hero.jpg')$$) = 1);
select prueba.esperar('super: ve la auditoría de cambios con autor e IP (x-forwarded-for, primera)',
  (select count(*) from auditoria_cambios) >= 5
  and not exists (select 1 from auditoria_cambios where id_usuario is distinct from '10000000-0000-0000-0000-000000000001')
  and not exists (select 1 from auditoria_cambios where ip is distinct from '190.25.3.4'));
select prueba.esperar('super: cambio de entidad guarda anterior y nuevo',
  (select cambios -> 'nombre_entidad' ->> 'anterior' = 'Invias' and cambios -> 'nombre_entidad' ->> 'nuevo' = 'Invias S.A.' from auditoria_cambios where tabla='entidad'));
rollback;

-- ================= firma institucional (migración 4) =================
begin; set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"30000000-0000-0000-0000-000000000003"}', true);
select prueba.esperar('firma: la entidad guarda su firma', prueba.filas($$insert into firma_entidad (id_entidad, firmante_nombre, firmante_cargo) values (1, 'Directora', 'Directora regional')$$) = 1);
select prueba.esperar('firma: la entidad la actualiza', prueba.filas($$update firma_entidad set firmante_cargo='Gerente' where id_entidad=1$$) = 1);
select prueba.esperar('firma: NO crea la de otra entidad', prueba.falla($$insert into firma_entidad (id_entidad, firmante_nombre) values (999, 'x')$$));
reset role;
select prueba.esperar('firma: el cambio queda en la auditoría', exists (select 1 from auditoria_cambios where tabla='firma_entidad' and id_registro='1' and id_usuario='30000000-0000-0000-0000-000000000003'));
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"40000000-0000-0000-0000-000000000004"}', true);
select prueba.esperar('firma: un ciudadano no la ve', (select count(*) from firma_entidad) = 0);
select prueba.esperar('firma: un ciudadano no la edita', prueba.filas($$update firma_entidad set firmante_nombre='x'$$) = 0);
select set_config('request.jwt.claims', '{"sub":"20000000-0000-0000-0000-000000000002"}', true);
select prueba.esperar('firma: la administración la ve', (select count(*) from firma_entidad) = 1);
rollback;

-- ================= validaciones ciudadanas (migración 5) =================
begin; set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"50000000-0000-0000-0000-000000000005"}', true);
select prueba.esperar('validar: Beto ve la descripción del reporte de Ana en el mapa', (select count(*) from puntos_mapa() where id_reporte = 1 and not propio) = 1);
select prueba.esperar('validar: la ficha pública de un reporte ajeno no trae al autor', (select not (detalle_publico_reporte(1) ? 'id_usuario') and detalle_publico_reporte(1) ->> 'titulo' is not null));
select prueba.esperar('validar: Beto puede validar el reporte abierto de Ana', (select (detalle_publico_reporte(1) ->> 'puede_validar')::boolean));
select prueba.esperar('validar: Beto confirma el reporte de Ana', prueba.filas($$insert into validacion_reporte (id_reporte, id_usuario, comentario) values (1, auth.uid(), 'Yo también lo vi')$$) = 1);
select prueba.esperar('validar: NO confirma dos veces', prueba.falla($$insert into validacion_reporte (id_reporte, id_usuario) values (1, auth.uid())$$));
select prueba.esperar('validar: NO confirma su propio reporte', prueba.falla($$insert into validacion_reporte (id_reporte, id_usuario) values (4, auth.uid())$$));
select prueba.esperar('validar: NO confirma un caso cerrado', prueba.falla($$insert into validacion_reporte (id_reporte, id_usuario) values (2, auth.uid())$$));
select prueba.esperar('validar: NO confirma a nombre de otro', prueba.falla($$insert into validacion_reporte (id_reporte, id_usuario) values (3, '40000000-0000-0000-0000-000000000004')$$));
select prueba.esperar('validar: agrega una foto desde su carpeta', prueba.filas($$insert into evidencia_validacion (id_validacion, url_archivo, tipo) values ((select id_validacion from validacion_reporte where id_usuario = auth.uid()), 'https://x.supabase.co/storage/v1/object/public/resportes-multimedia/50000000-0000-0000-0000-000000000005/f.jpg', 'foto')$$) = 1);
select prueba.esperar('validar: NO agrega fotos de carpetas ajenas', prueba.falla($$insert into evidencia_validacion (id_validacion, url_archivo, tipo) values ((select id_validacion from validacion_reporte where id_usuario = auth.uid()), 'https://x.supabase.co/storage/v1/object/public/resportes-multimedia/40000000-0000-0000-0000-000000000004/f.jpg', 'foto')$$));
select prueba.esperar('validar: la ficha cuenta la confirmación y la marca como suya', (select (detalle_publico_reporte(1) ->> 'validaciones')::int = 1 and detalle_publico_reporte(1) -> 'mi_validacion' is not null and jsonb_array_length(detalle_publico_reporte(1) -> 'comunidad' -> 0 -> 'evidencias') = 1));
select set_config('request.jwt.claims', '{"sub":"40000000-0000-0000-0000-000000000004"}', true);
select prueba.esperar('validar: a Ana le llegó el aviso', exists (select 1 from notificaciones where tipo = 'mensaje_sistema' and id_reporte = 1));
select prueba.esperar('validar: Ana (dueña) ve la confirmación', (select count(*) from validacion_reporte where id_reporte = 1) = 1);
select prueba.esperar('validar: Ana no puede borrar la confirmación de Beto', prueba.filas($$delete from validacion_reporte where id_reporte = 1$$) = 0);
select set_config('request.jwt.claims', '{"sub":"30000000-0000-0000-0000-000000000003"}', true);
select prueba.esperar('validar: una entidad no valida (solo ciudadanos)', prueba.falla($$insert into validacion_reporte (id_reporte, id_usuario) values (1, auth.uid())$$));
select set_config('request.jwt.claims', '{"sub":"50000000-0000-0000-0000-000000000005"}', true);
select prueba.esperar('validar: Beto retira su confirmación', prueba.filas($$delete from validacion_reporte where id_usuario = auth.uid()$$) = 1);
reset role; set local role anon;
select prueba.esperar('validar: sin sesión no hay ficha pública', prueba.falla($$select detalle_publico_reporte(1)$$));
rollback;
