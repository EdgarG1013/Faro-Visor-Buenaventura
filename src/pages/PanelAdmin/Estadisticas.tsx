import { useSeo } from '@/hooks/useSeo'
import { useConsulta } from '@/hooks/useConsulta'
import { listarCasos } from '@/api/adminService'
import { PanelEstadisticas } from '@/components/estadisticas/PanelEstadisticas'
import { EncabezadoPagina } from '@/components/panel/EncabezadoPagina'
import { ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'

export function Estadisticas() {
  useSeo({ titulo: 'Estadísticas' })
  const { datos, cargando, error, recargar } = useConsulta(() => listarCasos(), [])
  return (
    <div className="mx-auto max-w-6xl">
      <EncabezadoPagina titulo="Estadísticas" descripcion="Volumen de reportes, categorías, entidades y tiempos de resolución." />
      {error ? (
        <ErrorCarga alReintentar={() => void recargar()} texto="No pudimos cargar las estadísticas." />
      ) : cargando ? (
        <div className="space-y-4">
          <Esqueleto className="h-24" />
          <Esqueleto className="h-72" />
        </div>
      ) : (
        <PanelEstadisticas casos={datos ?? []} alcance="admin" nombreInforme="Estadísticas generales" />
      )}
    </div>
  )
}
