import { useSeo } from '@/hooks/useSeo'
import { MapaReportes } from '@/components/mapa/MapaReportes'

export function MapaAdmin() {
  useSeo({ titulo: 'Mapa de reportes' })
  return <MapaReportes modo="admin" />
}
