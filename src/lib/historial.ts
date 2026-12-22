import type { CamposModificados, RegistroAuditoria } from '@/types/database'
import { ESTILO_ESTADO } from '@/constants/estados'
import { formatearFechaHora } from '@/lib/formato'

/** Campos internos que no aportan al ciudadano. */
const IGNORADOS = new Set(['ultima_modificacion', 'id_reporte', 'id_usuario', 'fecha_creacion', 'eliminado', 'fecha_eliminacion'])

const vacio = (v: unknown) => v === null || v === undefined || v === ''

/**
 * Convierte cualquiera de los dos formatos de auditoría en una lista uniforme
 * de cambios `{campo: {anterior, nuevo}}`, sin campos que no cambiaron.
 */
export function cambiosDe(r: RegistroAuditoria): CamposModificados {
  const salida: CamposModificados = {}
  const campos = r.campos_modificados ?? {}
  const antes = r.valores_anteriores ?? null
  const despues = r.valores_nuevos ?? null

  for (const [campo, valor] of Object.entries(campos)) {
    if (IGNORADOS.has(campo)) continue
    let anterior: unknown
    let nuevo: unknown
    if (valor && typeof valor === 'object' && ('anterior' in valor || 'nuevo' in valor)) {
      ;({ anterior, nuevo } = valor as { anterior?: unknown; nuevo?: unknown })
    } else if (antes || despues) {
      // Formato del trigger: `{campo: true}` + filas completas
      anterior = antes?.[campo]
      nuevo = despues?.[campo]
    } else continue
    if (vacio(anterior) && vacio(nuevo)) continue
    if (JSON.stringify(anterior ?? null) === JSON.stringify(nuevo ?? null)) continue
    salida[campo] = { anterior: anterior ?? null, nuevo: nuevo ?? null }
  }

  // Trigger sin marcas: comparar las filas completas
  if (!Object.keys(campos).length && antes && despues) {
    for (const campo of Object.keys(despues)) {
      if (IGNORADOS.has(campo)) continue
      if (JSON.stringify(antes[campo] ?? null) !== JSON.stringify(despues[campo] ?? null)) {
        salida[campo] = { anterior: antes[campo] ?? null, nuevo: despues[campo] ?? null }
      }
    }
  }
  return salida
}

export interface EventoHistorial extends RegistroAuditoria {
  cambios: CamposModificados
}

/** true si todos los cambios de `a` aparecen con los mismos valores en `b`. */
function contenido(a: CamposModificados, b: CamposModificados): boolean {
  return Object.entries(a).every(([campo, c]) => campo in b && JSON.stringify(c) === JSON.stringify(b[campo]))
}

/**
 * Normaliza el historial y une los registros duplicados: cada cambio suele
 * quedar dos veces (uno de la aplicación y otro del trigger de la base) con
 * segundos de diferencia. Se conserva el que tenga más información.
 */
export function prepararHistorial(registros: RegistroAuditoria[]): EventoHistorial[] {
  const eventos: EventoHistorial[] = []
  for (const r of registros) {
    const evento: EventoHistorial = { ...r, cambios: cambiosDe(r) }
    // Una edición sin ningún cambio visible no aporta nada al historial
    if (r.accion === 'editar' && !Object.keys(evento.cambios).length && !r.razon) continue

    const cercano = (e: EventoHistorial) =>
      e.accion === r.accion && Math.abs(new Date(e.fecha_accion).getTime() - new Date(r.fecha_accion).getTime()) < 15000
    const igualOMenor = eventos.find((e) => cercano(e) && contenido(evento.cambios, e.cambios))
    if (igualOMenor) {
      if (!igualOMenor.razon && r.razon) igualOMenor.razon = r.razon
      continue
    }
    // Si este registro es más completo que uno ya guardado, lo reemplaza
    const menor = eventos.findIndex((e) => cercano(e) && contenido(e.cambios, evento.cambios))
    if (menor >= 0) {
      evento.razon ||= eventos[menor].razon
      eventos[menor] = evento
      continue
    }
    eventos.push(evento)
  }
  return eventos
}

export const NOMBRE_CAMPO: Record<string, string> = {
  titulo: 'Título',
  descripcion: 'Descripción',
  categoria: 'Categoría',
  direccion: 'Dirección',
  ubicacion_lat: 'Latitud',
  ubicacion_lng: 'Longitud',
  estado: 'Estado',
  prioridad: 'Prioridad',
  id_entidad_asignada: 'Entidad asignada',
  fecha_cierre: 'Fecha de cierre',
  observaciones_cierre: 'Observaciones de cierre',
  nota_admin: 'Nota del administrador',
  foto_evidencia: 'Evidencia',
  evidencias: 'Evidencias',
  // Usuarios, entidades y contenido del sitio (auditoría del superadministrador)
  nombre: 'Nombre',
  apellido: 'Apellido',
  rol: 'Rol',
  estado_cuenta: 'Estado de la cuenta',
  telefono: 'Teléfono',
  correo: 'Correo',
  foto_perfil: 'Foto de perfil',
  nombre_entidad: 'Nombre de la entidad',
  tipo_entidad: 'Tipo de entidad',
  correo_contacto: 'Correo de contacto',
  telefono_contacto: 'Teléfono de contacto',
  direccion_oficina: 'Dirección de la oficina',
  categorias_asignadas: 'Categorías que atiende',
  id_usuario: 'Usuario vinculado',
  activo: 'Activo',
  contenido_testimonio: 'Testimonio',
  nombre_ciudadano: 'Autor',
  url_imagen: 'Imagen',
  orden: 'Orden',
}

export const nombreCampo = (campo: string) => NOMBRE_CAMPO[campo] ?? campo.replace(/_/g, ' ')

/** Nombres de entidades conocidas, para no mostrar solo su número. */
export type NombresEntidad = Record<number, string>

export function mostrarValor(campo: string, valor: unknown, entidades: NombresEntidad = {}): string {
  if (valor === null || valor === undefined || valor === '') return '(vacío)'
  if (campo === 'id_entidad_asignada' && typeof valor === 'number') return entidades[valor] ?? `Entidad #${valor}`
  if (campo === 'estado' && typeof valor === 'string') return ESTILO_ESTADO[valor as keyof typeof ESTILO_ESTADO]?.etiqueta ?? valor
  if ((campo === 'ubicacion_lat' || campo === 'ubicacion_lng') && typeof valor === 'number') return valor.toFixed(5)
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No'
  if (Array.isArray(valor)) return valor.length ? valor.join(', ') : '(ninguna)'
  if (typeof valor === 'object') return JSON.stringify(valor)
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(valor)) return formatearFechaHora(valor)
  return String(valor)
}
