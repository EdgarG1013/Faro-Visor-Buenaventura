import { useSeo } from '@/hooks/useSeo'
import { MapaReportes } from '@/components/mapa/MapaReportes'
import { useEntidad } from '@/components/entidad/contexto'

export function MapaEntidad() {
  useSeo({ titulo: 'Mapa de reportes' })
  const entidad = useEntidad()
  return <MapaReportes modo="entidad" idEntidad={entidad.id_entidad} />
}
