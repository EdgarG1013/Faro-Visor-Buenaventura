import { useState } from 'react'
import { toast } from 'sonner'
import type { CasoAdmin } from '@/api/adminService'
import { ESTILO_ESTADO, ESTILO_PRIORIDAD } from '@/constants/estados'
import { categoriaPorValor } from '@/lib/clasificarReporte'
import { diasDeResolucion, filtrarPeriodo, formatoNumero, paraTorta, porCategoria, porEntidad, porGrupo, porMes, resumen, tiempoPorCategoria, type Periodo } from '@/lib/estadisticas'
import { comoSlug, descargarCsv } from '@/lib/exportar'
import { formatearFecha, formatearFechaHora, numeroCaso } from '@/lib/formato'
import { cn } from '@/lib/utils'
import { useFormatoGrafica } from '@/hooks/useFormatoGrafica'
import { BarraSegmentada, BarrasHorizontales, Columnas, Dona, FichaDato, Linea, TablaDatos, TarjetaGrafica } from './Graficas'
import { MenuExportar } from './MenuExportar'
import { FORMATO } from './formatos'

const MAREA = 'var(--color-marea)'
const PACIFICO = 'var(--color-pacifico-700)'
const TEXTO_PERIODO: Record<Periodo, string> = { '6': 'Últimos 6 meses', '12': 'Últimos 12 meses', todo: 'Todo el historial' }

interface PanelEstadisticasProps {
  casos: CasoAdmin[]
  /** `admin` suma la gráfica de casos por entidad. */
  alcance: 'admin' | 'entidad'
  /** Nombre del informe en la exportación ("Estadísticas generales", "Estadísticas de Invias"). */
  nombreInforme: string
}

/**
 * Estadísticas con un filtro de periodo para todo, formato elegible en cada
 * gráfica (barras, columnas, torta, línea) y exportación a CSV o PDF.
 */
export function PanelEstadisticas({ casos, alcance, nombreInforme }: PanelEstadisticasProps) {
  const [periodo, setPeriodo] = useState<Periodo>('12')
  const [fEstado, setFEstado] = useFormatoGrafica('estado', ['segmentada', 'torta', 'barras'] as const, 'segmentada')
  const [fMes, setFMes] = useFormatoGrafica('mes', ['columnas', 'linea'] as const, 'columnas')
  const [fCategoria, setFCategoria] = useFormatoGrafica('categoria', ['barras', 'torta', 'columnas'] as const, 'barras')
  const [fTiempo, setFTiempo] = useFormatoGrafica('tiempo', ['barras', 'columnas'] as const, 'barras')

  const { lista, meses: cantidadMeses } = filtrarPeriodo(casos, periodo)
  const r = resumen(lista)
  const grupos = porGrupo(lista)
  const meses = porMes(lista, cantidadMeses)
  const categorias = porCategoria(lista)
  const entidades = alcance === 'admin' ? porEntidad(lista) : []
  const tiempos = tiempoPorCategoria(lista)
  const textoPeriodo = TEXTO_PERIODO[periodo]
  const dias = (v: number | null) => (v === null ? '—' : `${formatoNumero.format(v)} días`)
  const conEje = (datos: typeof categorias) => datos.map((d) => ({ ...d, eje: d.etiqueta.replace(' y ', ' y\n') }))

  const archivo = (tipo: string) => `faro-visor-${tipo}-${comoSlug(nombreInforme)}-${periodo === 'todo' ? 'todo' : `${periodo}-meses`}-${new Date().toISOString().slice(0, 10)}.csv`

  const exportarResumen = () => {
    const filas: unknown[][] = [
      [`Faro Visor Buenaventura · ${nombreInforme}`],
      ['Periodo', textoPeriodo],
      ['Generado', formatearFechaHora(new Date().toISOString())],
      [],
      ['Resumen', 'Valor'],
      ['Total de reportes', r.total],
      ['Casos abiertos', r.abiertos],
      ['Casos resueltos', r.resueltos],
      ['Tiempo promedio de resolución (días)', r.promedioDias ?? ''],
      [],
      ['Estado', 'Casos', 'Porcentaje'],
      ...grupos.map((g) => [g.etiqueta, g.valor, r.total ? `${Math.round((g.valor / r.total) * 100)}%` : '0%']),
      [],
      ['Mes', 'Reportes'],
      ...meses.map((m) => [m.etiqueta, m.valor]),
      [],
      ['Categoría', 'Reportes'],
      ...categorias.map((c) => [c.etiqueta, c.valor]),
      ...(entidades.length ? [[], ['Entidad', 'Casos'], ...entidades.map((e) => [e.etiqueta, e.valor])] : []),
      [],
      ['Categoría', 'Días promedio de resolución'],
      ...(tiempos.length ? tiempos.map((t) => [t.etiqueta, t.valor]) : [['Sin casos cerrados con fecha de cierre', '']]),
    ]
    descargarCsv(archivo('estadisticas'), filas)
    toast.success('Resumen exportado', { description: 'Ábrelo con Excel, Google Sheets o LibreOffice.' })
  }

  const exportarCasos = () => {
    const filas: unknown[][] = [
      ['Caso', 'Título', 'Categoría', 'Estado', 'Prioridad', ...(alcance === 'admin' ? ['Entidad'] : []), 'Dirección', 'Fecha de reporte', 'Fecha de cierre', 'Días de resolución'],
      ...lista.map((c) => {
        const d = diasDeResolucion(c)
        return [
          numeroCaso(c.id_reporte),
          c.titulo ?? '',
          categoriaPorValor(c.categoria).nombre,
          ESTILO_ESTADO[c.estado]?.etiqueta ?? c.estado,
          ESTILO_PRIORIDAD[c.prioridad ?? 'media']?.etiqueta ?? '',
          ...(alcance === 'admin' ? [c.entidad?.nombre_entidad ?? 'Sin asignar'] : []),
          c.direccion ?? '',
          formatearFecha(c.fecha_creacion),
          c.fecha_cierre ? formatearFecha(c.fecha_cierre) : '',
          d === null ? '' : Math.round(d * 10) / 10,
        ]
      }),
    ]
    descargarCsv(archivo('casos'), filas)
    toast.success(`${lista.length} casos exportados`)
  }

  return (
    <div className="space-y-6">
      {/* Encabezado solo para la impresión */}
      <div className="hidden print:block">
        <p className="text-sm text-pizarra">Faro Visor Buenaventura · {nombreInforme}</p>
        <p className="text-sm text-pizarra">{textoPeriodo} · Generado el {formatearFechaHora(new Date().toISOString())}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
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
        <MenuExportar alExportarResumen={exportarResumen} alExportarCasos={exportarCasos} />
      </div>

      <section aria-label="Resumen" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <FichaDato etiqueta="Total de reportes" valor={r.total} />
        <FichaDato etiqueta="Casos abiertos" valor={r.abiertos} />
        <FichaDato etiqueta="Casos resueltos" valor={r.resueltos} />
        <FichaDato etiqueta="Tiempo promedio de resolución" valor={dias(r.promedioDias)} nota={r.minimoDias !== null ? `Mínimo ${dias(r.minimoDias)}, máximo ${dias(r.maximoDias)}` : 'Aún no hay casos cerrados con fecha de cierre'} />
      </section>

      <TarjetaGrafica
        titulo="Estado de los casos"
        descripcion="Pendientes, en progreso y resueltos sobre el total."
        formatos={[FORMATO.segmentada, FORMATO.torta, FORMATO.barras]}
        formato={fEstado}
        alCambiarFormato={setFEstado}
        tabla={<TablaDatos datos={grupos} columnaValor="Casos" />}
      >
        {fEstado === 'torta' ? (
          <Dona partes={grupos} nombre="Estado de los casos" />
        ) : fEstado === 'barras' ? (
          <BarrasHorizontales datos={grupos} color={MAREA} colorPorDato vacio="Aún no hay casos." />
        ) : (
          <BarraSegmentada partes={grupos} nombre="Estado de los casos" />
        )}
      </TarjetaGrafica>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <TarjetaGrafica
          titulo="Reportes por mes"
          descripcion={textoPeriodo + '.'}
          formatos={[FORMATO.columnas, FORMATO.linea]}
          formato={fMes}
          alCambiarFormato={setFMes}
          tabla={<TablaDatos datos={meses} columnaValor="Reportes" />}
        >
          {fMes === 'linea' ? <Linea datos={meses} color={MAREA} etiquetaValor="reportes" /> : <Columnas datos={meses} color={MAREA} etiquetaValor="reportes" />}
        </TarjetaGrafica>

        <TarjetaGrafica
          titulo="Reportes por categoría"
          descripcion={fCategoria === 'torta' ? 'Las cuatro categorías principales; el resto, juntas.' : 'Categorías más reportadas.'}
          formatos={[FORMATO.barras, FORMATO.torta, FORMATO.columnas]}
          formato={fCategoria}
          alCambiarFormato={setFCategoria}
          tabla={<TablaDatos datos={categorias} columnaValor="Reportes" />}
        >
          {fCategoria === 'torta' ? (
            <Dona partes={paraTorta(categorias)} nombre="Reportes por categoría" unidad="reportes" />
          ) : fCategoria === 'columnas' ? (
            categorias.length ? <Columnas datos={conEje(categorias)} color={MAREA} etiquetaValor="reportes" /> : <p className="py-6 text-center text-sm text-pizarra">Aún no hay reportes.</p>
          ) : (
            <BarrasHorizontales datos={categorias} color={MAREA} vacio="Aún no hay reportes." />
          )}
        </TarjetaGrafica>
      </div>

      {alcance === 'admin' && (
        <TarjetaGrafica titulo="Casos por entidad" descripcion="Carga de trabajo de cada entidad responsable." tabla={<TablaDatos datos={entidades} columnaValor="Casos" />}>
          <BarrasHorizontales datos={entidades} color={PACIFICO} vacio="Aún no hay casos." />
        </TarjetaGrafica>
      )}

      <TarjetaGrafica
        titulo="Tiempo promedio de resolución por categoría"
        descripcion="Días entre el reporte y su cierre, solo casos resueltos."
        formatos={[FORMATO.barras, FORMATO.columnas]}
        formato={fTiempo}
        alCambiarFormato={setFTiempo}
        tabla={<TablaDatos datos={tiempos} columnaValor="Días promedio" />}
      >
        {fTiempo === 'columnas' && tiempos.length ? (
          <Columnas datos={conEje(tiempos)} color={PACIFICO} etiquetaValor="días" />
        ) : (
          <BarrasHorizontales datos={tiempos} color={PACIFICO} sufijo=" días" vacio="Aún no hay casos cerrados con fecha de cierre." />
        )}
      </TarjetaGrafica>
    </div>
  )
}
