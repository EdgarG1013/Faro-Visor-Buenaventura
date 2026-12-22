import {
  Bus,
  Droplets,
  HeartPulse,
  Lightbulb,
  type LucideIcon,
  Construction,
  ShieldAlert,
  Trash2,
  Trees,
  Waves,
  CircleHelp,
} from 'lucide-react'

/**
 * Categorías de reporte. `valor` es el texto exacto que guarda la columna
 * `reporte.categoria` en la base de datos del sistema anterior; `nombre` es
 * como se muestra en la interfaz.
 */
export interface Categoria {
  id: string
  /** Las seis que se destacan en la landing (igual que en la versión anterior). */
  principal?: boolean
  valor: string
  nombre: string
  descripcion: string
  icono: LucideIcon
  /** Color del marcador en el mapa (los mismos de la plataforma anterior). */
  color: string
}

export const CATEGORIAS: Categoria[] = [
  { id: 'luminarias_dañadas', principal: true, valor: 'Luminarias Dañadas', nombre: 'Luminarias dañadas', descripcion: 'Postes de luz apagados, intermitentes o caídos.', icono: Lightbulb, color: '#fbbf24' },
  { id: 'vias_mal_estado', principal: true, valor: 'Vías en Mal Estado', nombre: 'Vías en mal estado', descripcion: 'Huecos, pavimento roto y andenes peligrosos.', icono: Construction, color: '#f97316' },
  { id: 'basura_no_recogida', principal: true, valor: 'Basura No Recogida', nombre: 'Basura no recogida', descripcion: 'Residuos acumulados o días sin recolección.', icono: Trash2, color: '#22c55e' },
  { id: 'alcantarillado_drenaje', principal: true, valor: 'Alcantarillado / Drenaje', nombre: 'Alcantarillado y drenaje', descripcion: 'Alcantarillas tapadas, aguas negras y encharcamientos.', icono: Waves, color: '#3b82f6' },
  { id: 'servicios_publicos', principal: true, valor: 'Servicios Públicos', nombre: 'Servicios públicos', descripcion: 'Cortes de agua, luz, gas o telecomunicaciones.', icono: Droplets, color: '#ef4444' },
  { id: 'espacio_publico', valor: 'Espacio Público', nombre: 'Espacio público', descripcion: 'Parques, plazas y zonas verdes descuidadas.', icono: Trees, color: '#6b7280' },
  { id: 'seguridad_ciudadana', valor: 'Seguridad Ciudadana', nombre: 'Seguridad ciudadana', descripcion: 'Problemas de convivencia y puntos inseguros.', icono: ShieldAlert, color: '#6b7280' },
  { id: 'transporte_publico', valor: 'Transporte Público', nombre: 'Transporte público', descripcion: 'Rutas, paraderos y terminales en mal estado.', icono: Bus, color: '#6b7280' },
  { id: 'salud_publica', valor: 'Salud Pública', nombre: 'Salud pública', descripcion: 'Focos de plagas, aguas estancadas y riesgos sanitarios.', icono: HeartPulse, color: '#6b7280' },
  { id: 'otros_problemas', principal: true, valor: 'Otros Problemas', nombre: 'Otros problemas', descripcion: '¿No encaja en ninguna? Repórtalo igual y lo clasificamos.', icono: CircleHelp, color: '#6b7280' },
]

/** Estados de un reporte, en orden. Coinciden con el CHECK de `reporte.estado`. */
export type EstadoReporte = 'registrado' | 'en revisión' | 'en proceso' | 'cerrado' | 'cerrado y aprobado'

export const ESTADOS: { valor: EstadoReporte; nombre: string; detalle: string }[] = [
  { valor: 'registrado', nombre: 'Registrado', detalle: 'Tu reporte entra con la foto, la ubicación en el mapa y tu descripción.' },
  { valor: 'en revisión', nombre: 'En revisión', detalle: 'Se verifica que esté completo y se asigna a la entidad responsable.' },
  { valor: 'en proceso', nombre: 'En proceso', detalle: 'La entidad trabaja en el problema y te responde con avances y evidencias.' },
  { valor: 'cerrado', nombre: 'Cerrado', detalle: 'La entidad da el caso por atendido y explica qué se hizo.' },
  { valor: 'cerrado y aprobado', nombre: 'Cerrado y aprobado', detalle: 'Se confirma que quedó resuelto y puedes calificar la atención.' },
]
