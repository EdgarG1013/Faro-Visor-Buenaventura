insert into auth.users values
 ('10000000-0000-0000-0000-000000000001','super@x.co'), ('20000000-0000-0000-0000-000000000002','admin@x.co'),
 ('30000000-0000-0000-0000-000000000003','entidad@x.co'), ('40000000-0000-0000-0000-000000000004','ana@x.co'),
 ('50000000-0000-0000-0000-000000000005','beto@x.co'), ('60000000-0000-0000-0000-000000000006','nuevo@x.co'),
 ('70000000-0000-0000-0000-000000000007','admininactivo@x.co'), ('80000000-0000-0000-0000-000000000008','nuevoadmin@x.co');
insert into public.usuario (id, nombre, rol, estado_cuenta, correo, telefono, tipo_admin, permisos_paneles) values
 ('10000000-0000-0000-0000-000000000001','Super','admin_super','activo','super@x.co',null,'super','{dashboard}'),
 ('20000000-0000-0000-0000-000000000002','Admin','admin','activo','admin@x.co',null,'normal','{dashboard}'),
 ('30000000-0000-0000-0000-000000000003','Entidad','entidad','activo','entidad@x.co','300','super','{dashboard}'),
 ('40000000-0000-0000-0000-000000000004','Ana','ciudadano','activo','ana@x.co','311',null,null),
 ('50000000-0000-0000-0000-000000000005','Beto','ciudadano','activo','beto@x.co','322',null,null),
 ('70000000-0000-0000-0000-000000000007','Inactivo','admin','inactivo','admininactivo@x.co',null,'normal',null);
insert into public.entidad (nombre_entidad, tipo_entidad, estado, categorias_asignadas, id_usuario) values ('Invias','publica','activo','["vias_mal_estado"]','30000000-0000-0000-0000-000000000003');
insert into public.tipo_entidad (nombre_tipo, activo) values ('publica', true);
insert into public.reporte (id_usuario, id_entidad_asignada, titulo, estado, prioridad, ubicacion_lat, ubicacion_lng) values
 ('40000000-0000-0000-0000-000000000004', null, 'R1 Ana registrado', 'registrado', 'media', 3.88, -77.0),
 ('40000000-0000-0000-0000-000000000004', 1, 'R2 Ana cerrado', 'cerrado', 'alta', 3.89, -77.01),
 ('50000000-0000-0000-0000-000000000005', 1, 'R3 Beto en proceso', 'en proceso', 'media', 3.87, -77.02),
 ('50000000-0000-0000-0000-000000000005', null, 'R4 Beto registrado', 'registrado', 'media', 3.86, -77.03);
insert into public.adjunto (id_reporte, tipo, url_archivo) values (1,'documento','https://x/a.jpg'), (1,'documento','https://x/b.MP4?t=1'), (3,'documento','https://x/c.pdf');
insert into public.respuesta_entidad (id_reporte, id_usuario_responde, mensaje) values (2,'30000000-0000-0000-0000-000000000003','Cerramos el caso');
insert into public.notificaciones (id_usuario, id_reporte, tipo, titulo, mensaje) values ('40000000-0000-0000-0000-000000000004',2,'cambio_estado','t','m'), ('50000000-0000-0000-0000-000000000005',3,'cambio_estado','t','m');
insert into public.testimonios (nombre_ciudadano, contenido_testimonio, activo) values ('Publicado','Bien', true), ('Pendiente','Por revisar', false);
insert into public.configuracion_imagenes (tipo, url_imagen, activo) values ('landing_hero','https://x/1.jpg', true), ('landing_hero','https://x/2.jpg', false);
insert into public.keepalive_cron (action_type) values ('cron_ping');
insert into public.ubicacion_reporte (id_reporte) values (1);  -- para probar que una tabla con datos NO se borra
