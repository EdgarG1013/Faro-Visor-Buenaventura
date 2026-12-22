import type { Reporte } from '@/types/database'
import { GRUPOS, ORDEN_GRUPOS, grupoDe, type GrupoEstado } from '@/constants/estados'
import { categoriaPorValor } from '@/lib/clasificarReporte'

const DIA = 24 * 60 * 60 * 1000
const mesCorto = new Intl.DateTimeFormat('es-CO', { month: 'short' })

export interface Dato {
  etiqueta: string
  valor: number
  /** Rótulo corto para el eje (por defecto, la etiqueta). */
  eje?: string
}

/** Días entre la creación y el cierre de un reporte cerrado (o null). */
function diasDeResolucion(r: Pick<Reporte, 'fecha_creacion' | 'fecha_cierre' | 'estado'>): number | null {
  if (!r.fecha_cierre || grupoDe(r.estado) !== 'resuelto') return null
  const dias = (new Date(r.fecha_cierre).getTime() - new Date(r.fecha_creacion).getTime()) / DIA
  return dias >= 0 ? dias : null
}

export function porGrupo(reportes: Pick<Reporte, 'estado'>[]): (Dato & { grupo: GrupoEstado; color: string })[] {
  return ORDEN_GRUPOS.map((grupo) => ({
    grupo,
    etiqueta: GRUPOS[grupo].filtro,
    color: GRUPOS[grupo].punto,
    valor: reportes.filter((r) => grupoDe(r.estado) === grupo).length,
  }))
}

/** Reportes creados en cada uno de los últimos `meses` meses (incluido el actual). */
export function porMes(reportes: Pick<Reporte, 'fecha_creacion'>[], meses = 6): Dato[] {
  const hoy = new Date()
  return Array.from({ length: meses }, (_, i) => {
    const inicio = new Date(hoy.getFullYear(), hoy.getMonth() - (meses - 1 - i), 1)
    const fin = new Date(inicio.getFullYear(), inicio.getMonth() + 1, 1)
    const mes = mesCorto.format(inicio).replace('.', '')
    // Con más de un año, el mes lleva el año para no repetirse (y servir de clave única)
    const etiqueta = mes.charAt(0).toUpperCase() + mes.slice(1) + (meses > 12 ? ` ${String(inicio.getFullYear()).slice(2)}` : '')
    const corto = mes.slice(0, 3)
    // En el eje: tres letras, y el año solo en el primer mes y en enero
    const conAnio = meses > 12 && (i === 0 || inicio.getMonth() === 0)
    return {
      etiqueta,
      eje: `${corto.charAt(0).toUpperCase()}${corto.slice(1)}${conAnio ? `
${inicio.getFullYear()}` : ''}`,
      valor: reportes.filter((r) => {
        const f = new Date(r.fecha_creacion)
        return f >= inicio && f < fin
      }).length,
    }
  })
}

export function porCategoria(reportes: Pick<Reporte, 'categoria'>[]): Dato[] {
  const conteo = new Map<string, number>()
  for (const r of reportes) {
    const nombre = categoriaPorValor(r.categoria).nombre
    conteo.set(nombre, (conteo.get(nombre) ?? 0) + 1)
  }
  return [...conteo].map(([etiqueta, valor]) => ({ etiqueta, valor })).sort((a, b) => b.valor - a.valor)
}

/** Promedio de días de resolución por categoría (solo categorías con casos resueltos). */
export function tiempoPorCategoria(reportes: Pick<Reporte, 'categoria' | 'fecha_creacion' | 'fecha_cierre' | 'estado'>[]): Dato[] {
  const acumulado = new Map<string, number[]>()
  for (const r of reportes) {
    const dias = diasDeResolucion(r)
    if (dias === null) continue
    const nombre = categoriaPorValor(r.categoria).nombre
    acumulado.set(nombre, [...(acumulado.get(nombre) ?? []), dias])
  }
  return [...acumulado]
    .map(([etiqueta, lista]) => ({ etiqueta, valor: Math.round((lista.reduce((a, b) => a + b, 0) / lista.length) * 10) / 10 }))
    .sort((a, b) => b.valor - a.valor)
}

export function resumen(reportes: Pick<Reporte, 'estado' | 'fecha_creacion' | 'fecha_cierre'>[]) {
  const tiempos = reportes.map(diasDeResolucion).filter((d): d is number => d !== null)
  const hoy = new Date().toDateString()
  return {
    total: reportes.length,
    abiertos: reportes.filter((r) => grupoDe(r.estado) !== 'resuelto').length,
    resueltos: reportes.filter((r) => grupoDe(r.estado) === 'resuelto').length,
    pendientes: reportes.filter((r) => grupoDe(r.estado) === 'pendiente').length,
    hoy: reportes.filter((r) => new Date(r.fecha_creacion).toDateString() === hoy).length,
    promedioDias: tiempos.length ? Math.round((tiempos.reduce((a, b) => a + b, 0) / tiempos.length) * 10) / 10 : null,
    minimoDias: tiempos.length ? Math.round(Math.min(...tiempos) * 10) / 10 : null,
    maximoDias: tiempos.length ? Math.round(Math.max(...tiempos) * 10) / 10 : null,
  }
}

export type Periodo = '6' | '12' | 'todo'

/** Reportes dentro del periodo y cantidad de meses que abarca (para la gráfica por mes). */
export function filtrarPeriodo<T extends Pick<Reporte, 'fecha_creacion'>>(reportes: T[], periodo: Periodo): { lista: T[]; meses: number } {
  const hoy = new Date()
  if (periodo === 'todo') {
    const primero = reportes.reduce<Date | null>((min, r) => {
      const f = new Date(r.fecha_creacion)
      return !min || f < min ? f : min
    }, null)
    const meses = primero ? (hoy.getFullYear() - primero.getFullYear()) * 12 + hoy.getMonth() - primero.getMonth() + 1 : 6
    return { lista: reportes, meses: Math.min(Math.max(meses, 1), 36) }
  }
  const meses = Number(periodo)
  const desde = new Date(hoy.getFullYear(), hoy.getMonth() - (meses - 1), 1)
  return { lista: reportes.filter((r) => new Date(r.fecha_creacion) >= desde), meses }
}

export const formatoNumero = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 })
