import type { EstadoReporte, Prioridad } from '@/types/database'

/**
 * Colores y agrupación de estados tal como los usaba la plataforma anterior.
 * Grupos (listas, filtros, resumen): Pendiente ámbar, En progreso azul, Resuelto verde.
 * Estado exacto (detalle): registrado azul, en revisión amarillo, en proceso
 * naranja, cerrado esmeralda, cerrado y aprobado verde. Se conservan los tonos y
 * se ajusta el texto (o un grado del fondo) para cumplir contraste AA.
 */
export type GrupoEstado = 'pendiente' | 'en_progreso' | 'resuelto'

export const GRUPOS: Record<GrupoEstado, { etiqueta: string; filtro: string; insignia: string; punto: string }> = {
  pendiente: { etiqueta: 'Pendiente', filtro: 'Pendientes', insignia: 'border-amber-300 bg-amber-100 text-amber-800', punto: '#f59e0b' },
  en_progreso: { etiqueta: 'En progreso', filtro: 'En progreso', insignia: 'border-blue-300 bg-blue-100 text-blue-800', punto: '#3b82f6' },
  resuelto: { etiqueta: 'Resuelto', filtro: 'Resueltos', insignia: 'border-green-300 bg-green-100 text-green-800', punto: '#22c55e' },
}

export const ORDEN_GRUPOS: GrupoEstado[] = ['pendiente', 'en_progreso', 'resuelto']

export const ESTILO_ESTADO: Record<EstadoReporte, { etiqueta: string; solida: string; grupo: GrupoEstado }> = {
  registrado: { etiqueta: 'Registrado', solida: 'bg-blue-600 text-white', grupo: 'pendiente' },
  'en revisión': { etiqueta: 'En revisión', solida: 'bg-yellow-400 text-yellow-950', grupo: 'pendiente' },
  'en proceso': { etiqueta: 'En proceso', solida: 'bg-orange-500 text-orange-950', grupo: 'en_progreso' },
  cerrado: { etiqueta: 'Cerrado', solida: 'bg-emerald-500 text-emerald-950', grupo: 'resuelto' },
  'cerrado y aprobado': { etiqueta: 'Cerrado y aprobado', solida: 'bg-green-700 text-white', grupo: 'resuelto' },
}

export const grupoDe = (estado: EstadoReporte): GrupoEstado => ESTILO_ESTADO[estado]?.grupo ?? 'pendiente'

export const ESTILO_PRIORIDAD: Record<Prioridad, { etiqueta: string; insignia: string }> = {
  alta: { etiqueta: 'Alta', insignia: 'border-red-300 bg-red-100 text-red-800' },
  media: { etiqueta: 'Media', insignia: 'border-yellow-300 bg-yellow-100 text-yellow-800' },
  baja: { etiqueta: 'Baja', insignia: 'border-green-300 bg-green-100 text-green-800' },
}

/** Reglas de la plataforma anterior: qué puede hacer el ciudadano según el estado. */
export const puedeEditar = (estado: EstadoReporte) => estado === 'registrado' || estado === 'en revisión'
export const puedeEliminar = (estado: EstadoReporte) => estado === 'registrado'
export const estaCerrado = (estado: EstadoReporte) => estado === 'cerrado' || estado === 'cerrado y aprobado'
