import { useState } from 'react'
import { useSeo } from '@/hooks/useSeo'
import { useConsulta } from '@/hooks/useConsulta'
import { listarCasos } from '@/api/adminService'
import { filtrarPeriodo, formatoNumero, porCategoria, porGrupo, porMes, resumen, tiempoPorCategoria, type Periodo } from '@/lib/estadisticas'
import { cn } from '@/lib/utils'
import { BarraSegmentada, BarrasHorizontales, Columnas, FichaDato, TablaDatos, TarjetaGrafica } from '@/components/admin/Graficas'
import { EncabezadoPagina } from '@/components/panel/EncabezadoPagina'
import { ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'

const MAREA = 'var(--color-marea)'
const PACIFICO = 'var(--color-pacifico-700)'

export function Estadisticas() {
  useSeo({ titulo: 'Estadísticas' })
  const { datos, cargando, error, recargar } = useConsulta(() => listarCasos(), [])
  const [periodo, setPeriodo] = useState<Periodo>('12')
  const { lista, meses: cantidadMeses } = filtrarPeriodo(datos ?? [], periodo)
  const r = resumen(lista)
  const meses = porMes(lista, cantidadMeses)
  const textoPeriodo = { '6': 'Últimos 6 meses', '12': 'Últimos 12 meses', todo: 'Todo el historial' }[periodo]
  const categorias = porCategoria(lista)
  const tiempos = tiempoPorCategoria(lista)
  const dias = (v: number | null) => (v === null ? '—' : `${formatoNumero.format(v)} días`)

  return (
    <div className="mx-auto max-w-6xl">
      <EncabezadoPagina titulo="Estadísticas" descripcion="Volumen de reportes, categorías más frecuentes y tiempos de resolución." />
      {error ? (
        <ErrorCarga alReintentar={() => void recargar()} texto="No pudimos cargar las estadísticas." />
      ) : cargando ? (
        <div className="space-y-4">
          <Esqueleto className="h-24" />
          <Esqueleto className="h-72" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Un solo filtro para todas las gráficas */}
          <div role="group" aria-label="Periodo" className="inline-flex rounded-full border border-linea bg-white p-1">
            {(['6', '12', 'todo'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriodo(p)}
                aria-pressed={periodo === p}
                className={cn('rounded-full px-4 py-1.5 text-sm font-semibold transition-colors', periodo === p ? 'bg-marea text-white' : 'text-pizarra hover:text-marea')}
              >
                {{ '6': '6 meses', '12': '12 meses', todo: 'Todo' }[p]}
              </button>
            ))}
          </div>
          <section aria-label="Resumen" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <FichaDato etiqueta="Total de reportes" valor={r.total} />
            <FichaDato etiqueta="Casos abiertos" valor={r.abiertos} />
            <FichaDato etiqueta="Casos resueltos" valor={r.resueltos} />
            <FichaDato etiqueta="Tiempo promedio de resolución" valor={dias(r.promedioDias)} nota={r.minimoDias !== null ? `Mínimo ${dias(r.minimoDias)}, máximo ${dias(r.maximoDias)}` : 'Aún no hay casos cerrados con fecha de cierre'} />
          </section>

          <TarjetaGrafica titulo="Estado de los casos" descripcion="Pendientes, en progreso y resueltos sobre el total.">
            <BarraSegmentada partes={porGrupo(lista)} nombre="Estado de los casos" />
          </TarjetaGrafica>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <TarjetaGrafica
              titulo="Reportes por mes"
              descripcion={textoPeriodo + '.'}
              tabla={<TablaDatos datos={meses} columnaValor="Reportes" />}
            >
              <Columnas datos={meses} color={MAREA} etiquetaValor="reportes" />
            </TarjetaGrafica>

            <TarjetaGrafica
              titulo="Reportes por categoría"
              descripcion="Categorías más reportadas."
              tabla={<TablaDatos datos={categorias} columnaValor="Reportes" />}
            >
              <BarrasHorizontales datos={categorias} color={MAREA} vacio="Aún no hay reportes." />
            </TarjetaGrafica>
          </div>

          <TarjetaGrafica
            titulo="Tiempo promedio de resolución por categoría"
            descripcion="Días entre el reporte y su cierre, solo casos resueltos."
            tabla={<TablaDatos datos={tiempos} columnaValor="Días promedio" />}
          >
            <BarrasHorizontales datos={tiempos} color={PACIFICO} sufijo=" días" vacio="Aún no hay casos cerrados con fecha de cierre." />
          </TarjetaGrafica>
        </div>
      )}
    </div>
  )
}
