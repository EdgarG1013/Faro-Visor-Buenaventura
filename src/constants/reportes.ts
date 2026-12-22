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
}

export const CATEGORIAS: Categoria[] = [
  { id: 'luminarias_dañadas', principal: true, valor: 'Luminarias Dañadas', nombre: 'Luminarias dañadas', descripcion: 'Postes de luz apagados, intermitentes o caídos.', icono: Lightbulb },
  { id: 'vias_mal_estado', principal: true, valor: 'Vías en Mal Estado', nombre: 'Vías en mal estado', descripcion: 'Huecos, pavimento roto y andenes peligrosos.', icono: Construction },
  { id: 'basura_no_recogida', principal: true, valor: 'Basura No Recogida', nombre: 'Basura no recogida', descripcion: 'Residuos acumulados o días sin recolección.', icono: Trash2 },
  { id: 'alcantarillado_drenaje', principal: true, valor: 'Alcantarillado / Drenaje', nombre: 'Alcantarillado y drenaje', descripcion: 'Alcantarillas tapadas, aguas negras y encharcamientos.', icono: Waves },
  { id: 'servicios_publicos', principal: true, valor: 'Servicios Públicos', nombre: 'Servicios públicos', descripcion: 'Cortes de agua, luz, gas o telecomunicaciones.', icono: Droplets },
  { id: 'espacio_publico', valor: 'Espacio Público', nombre: 'Espacio público', descripcion: 'Parques, plazas y zonas verdes descuidadas.', icono: Trees },
  { id: 'seguridad_ciudadana', valor: 'Seguridad Ciudadana', nombre: 'Seguridad ciudadana', descripcion: 'Problemas de convivencia y puntos inseguros.', icono: ShieldAlert },
  { id: 'transporte_publico', valor: 'Transporte Público', nombre: 'Transporte público', descripcion: 'Rutas, paraderos y terminales en mal estado.', icono: Bus },
  { id: 'salud_publica', valor: 'Salud Pública', nombre: 'Salud pública', descripcion: 'Focos de plagas, aguas estancadas y riesgos sanitarios.', icono: HeartPulse },
  { id: 'otros_problemas', principal: true, valor: 'Otros Problemas', nombre: 'Otros problemas', descripcion: '¿No encaja en ninguna? Repórtalo igual y lo clasificamos.', icono: CircleHelp },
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
