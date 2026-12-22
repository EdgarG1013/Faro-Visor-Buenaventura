import type { CamposModificados, RegistroAuditoria } from '@/types/database'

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
