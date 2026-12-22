import type { ReactNode } from 'react'
import { Building2 } from 'lucide-react'
import { useSesion } from '@/hooks/useSesion'
import { useConsulta } from '@/hooks/useConsulta'
import { obtenerMiEntidad } from '@/api/entidadService'
import { LayoutPanel } from '@/components/panel/LayoutPanel'
import { EstadoVacio, ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'
import { ContextoEntidad } from './contexto'
import { CONFIG_ENTIDAD } from './navegacion'

/** Panel de la entidad: carga la entidad vinculada a la cuenta antes de mostrar las páginas. */
export function LayoutEntidad() {
  const { usuario } = useSesion()
  const entidad = useConsulta(() => obtenerMiEntidad(usuario!.id), [usuario?.id])

  let reemplazo: ReactNode
  if (entidad.error) reemplazo = <ErrorCarga alReintentar={() => void entidad.recargar()} texto="No pudimos cargar los datos de tu entidad." />
  else if (entidad.cargando) {
    reemplazo = (
      <div className="mx-auto max-w-6xl space-y-4" aria-busy>
        <Esqueleto className="h-9 w-1/2" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <Esqueleto key={i} className="h-24" />)}
        </div>
        <Esqueleto className="h-48" />
      </div>
    )
  } else if (!entidad.datos) {
    reemplazo = (
      <EstadoVacio
        icono={Building2}
        titulo="Tu cuenta aún no tiene una entidad asignada"
        texto="Pide a la administración de Faro Visor que vincule tu correo a la entidad que representas. Cuando lo haga, aquí verás los casos asignados."
      />
    )
  } else if (entidad.datos.estado === 'inactivo') {
    reemplazo = (
      <EstadoVacio
        icono={Building2}
        titulo={`${entidad.datos.nombre_entidad ?? 'Tu entidad'} está desactivada`}
        texto="Mientras esté desactivada no recibe casos nuevos ni puede responder. Si es un error, comunícate con la administración de Faro Visor."
      />
    )
  }

  return (
    <ContextoEntidad.Provider value={entidad.datos ?? null}>
      <LayoutPanel config={CONFIG_ENTIDAD} reemplazo={reemplazo} />
    </ContextoEntidad.Provider>
  )
}
