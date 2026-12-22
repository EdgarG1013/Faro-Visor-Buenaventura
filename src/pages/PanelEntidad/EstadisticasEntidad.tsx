import { useSeo } from '@/hooks/useSeo'
import { PanelEstadisticas } from '@/components/estadisticas/PanelEstadisticas'
import { EncabezadoPagina } from '@/components/panel/EncabezadoPagina'
import { ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'
import { useBandeja, useEntidad } from '@/components/entidad/contexto'

export function EstadisticasEntidad() {
  useSeo({ titulo: 'Estadísticas' })
  const entidad = useEntidad()
  const bandeja = useBandeja()
  return (
    <div className="mx-auto max-w-6xl">
      <EncabezadoPagina titulo="Estadísticas" descripcion={`Volumen, categorías y tiempos de resolución de los casos de ${entidad.nombre_entidad ?? 'tu entidad'}.`} />
      {bandeja.error ? (
        <ErrorCarga alReintentar={() => void bandeja.recargar()} texto="No pudimos cargar las estadísticas." />
      ) : bandeja.cargando ? (
        <div className="space-y-4">
          <Esqueleto className="h-24" />
          <Esqueleto className="h-72" />
        </div>
      ) : (
        <PanelEstadisticas casos={bandeja.datos ?? []} alcance="entidad" nombreInforme={`Estadísticas de ${entidad.nombre_entidad ?? 'la entidad'}`} />
      )}
    </div>
  )
}
