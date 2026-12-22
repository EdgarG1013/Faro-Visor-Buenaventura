import { useSeo } from '@/hooks/useSeo'
import { MapaReportes } from '@/components/mapa/MapaReportes'

export function Mapa() {
  useSeo({ titulo: 'Mapa de reportes' })
  return <MapaReportes modo="ciudadano" />
}
