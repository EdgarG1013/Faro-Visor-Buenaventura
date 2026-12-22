set client_encoding = 'UTF8';

-- =====================================================================
-- Faro Visor · 4 · Firma institucional de cada entidad
--
-- Datos con los que la entidad firma sus oficios de respuesta (PDF):
-- responsable, cargo e imagen de la firma. El logo es la foto de perfil de
-- la cuenta de la entidad. Solo la propia entidad (y la administración) los
-- ve; la entidad los edita. Los cambios quedan en auditoria_cambios.
-- Requiere las migraciones 1 a 3.
-- =====================================================================

create table if not exists public.firma_entidad (
  id_entidad bigint primary key references public.entidad (id_entidad) on delete cascade,
  firmante_nombre text,
  firmante_cargo text,
  firma_url text,
  ciudad text not null default 'Buenaventura',
  actualizado timestamptz not null default now()
);

comment on table public.firma_entidad is 'Firma de los oficios de respuesta de cada entidad (responsable, cargo e imagen).';

alter table public.firma_entidad enable row level security;

drop policy if exists "firma: leer la propia" on public.firma_entidad;
create policy "firma: leer la propia" on public.firma_entidad for select to authenticated
using (id_entidad = public.entidad_actual() or public.es_admin());

drop policy if exists "firma: crear la propia" on public.firma_entidad;
create policy "firma: crear la propia" on public.firma_entidad for insert to authenticated
with check (id_entidad = public.entidad_actual() or public.es_superadmin());

drop policy if exists "firma: editar la propia" on public.firma_entidad;
create policy "firma: editar la propia" on public.firma_entidad for update to authenticated
using (id_entidad = public.entidad_actual() or public.es_superadmin())
with check (id_entidad = public.entidad_actual() or public.es_superadmin());

drop trigger if exists auditar_firma_entidad on public.firma_entidad;
create trigger auditar_firma_entidad after insert or update or delete on public.firma_entidad
  for each row execute function public.auditar_cambio('id_entidad');
