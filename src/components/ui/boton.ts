import { cn } from '@/lib/utils'

type Variante = 'haz' | 'marea' | 'contorno-claro' | 'contorno'

const base =
  'inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-base font-semibold transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50'

const variantes: Record<Variante, string> = {
  haz: 'bg-haz text-hondo hover:bg-haz-300',
  marea: 'bg-marea text-white hover:bg-marea-800',
  'contorno-claro': 'border-2 border-white/40 text-white hover:border-white hover:bg-white/5',
  contorno: 'border-2 border-marea/25 text-marea hover:border-marea',
}

/** Clases de botón reutilizables; sirven tanto para `<button>` como para `<Link>`. */
export function botonClases(variante: Variante = 'marea', extra?: string) {
  return cn(base, variantes[variante], extra)
}
