import { CATEGORIAS } from '@/constants/reportes'

/**
 * Clasificación automática por palabras clave (misma lógica de la plataforma
 * anterior). Devuelve el `valor` de la categoría tal como se guarda en la BD.
 */
const PALABRAS_CLAVE: Record<string, string[]> = {
  'Luminarias Dañadas': ['luminaria', 'luz', 'alumbrado', 'poste', 'bombillo', 'bombilla', 'farol', 'oscuro'],
  'Vías en Mal Estado': ['vía', 'via', 'calle', 'carretera', 'pavimento', 'hueco', 'bache', 'asfalto', 'andén', 'anden'],
  'Alcantarillado / Drenaje': ['alcantarilla', 'desagüe', 'desague', 'drenaje', 'inundación', 'inundacion', 'aguas negras', 'canal', 'encharca'],
  'Basura No Recogida': ['basura', 'residuos', 'escombros', 'recolección', 'recoleccion', 'desechos'],
  'Servicios Públicos': ['agua', 'electricidad', 'energía', 'energia', 'gas', 'acueducto', 'internet'],
  'Espacio Público': ['parque', 'plaza', 'zona verde', 'cancha', 'árbol', 'arbol'],
  'Seguridad Ciudadana': ['robo', 'inseguridad', 'atraco', 'riña', 'pelea'],
  'Transporte Público': ['bus', 'buseta', 'paradero', 'terminal', 'transporte'],
  'Salud Pública': ['plaga', 'ratas', 'zancudo', 'mosquito', 'estancada', 'olor'],
}

/** Entidad que normalmente atiende cada categoría (sugerencia; la asignación real la hace la administración). */
const ENTIDAD_SUGERIDA: Record<string, string> = {
  'Luminarias Dañadas': 'Secretaría de Infraestructura, Alumbrado Público',
  'Vías en Mal Estado': 'Secretaría de Obras Públicas',
  'Alcantarillado / Drenaje': 'Empresa de Acueducto y Alcantarillado',
  'Basura No Recogida': 'Empresa de Servicios Públicos, Aseo',
  'Servicios Públicos': 'Empresa de Servicios Públicos',
}

export function clasificarReporte(titulo: string, descripcion: string): string {
  const texto = `${titulo} ${descripcion}`.toLowerCase()
  for (const [categoria, palabras] of Object.entries(PALABRAS_CLAVE)) {
    if (palabras.some((p) => texto.includes(p))) return categoria
  }
  return 'Otros Problemas'
}

export function entidadSugerida(categoria: string): string {
  return ENTIDAD_SUGERIDA[categoria] ?? 'Secretaría de Atención Ciudadana'
}

/** Busca la categoría por su valor en la BD, tolerando nombres antiguos. */
export function categoriaPorValor(valor: string | null) {
  const normalizado = (valor ?? '').toLowerCase()
  return (
    CATEGORIAS.find((c) => c.valor.toLowerCase() === normalizado) ??
    CATEGORIAS.find((c) => normalizado && c.valor.toLowerCase().startsWith(normalizado.split(' ')[0])) ??
    CATEGORIAS[CATEGORIAS.length - 1]
  )
}
