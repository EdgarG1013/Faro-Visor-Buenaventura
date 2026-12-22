import { ChartBarBig, ChartColumnBig, ChartLine, ChartPie, Rows3 } from 'lucide-react'
import type { OpcionFormato } from './Graficas'

/** Formatos de gráfica que se pueden elegir en cada tarjeta. */
export const FORMATO = {
  segmentada: { id: 'segmentada', etiqueta: 'Barra de partes', icono: Rows3 },
  barras: { id: 'barras', etiqueta: 'Barras', icono: ChartBarBig },
  columnas: { id: 'columnas', etiqueta: 'Columnas', icono: ChartColumnBig },
  torta: { id: 'torta', etiqueta: 'Torta', icono: ChartPie },
  linea: { id: 'linea', etiqueta: 'Línea', icono: ChartLine },
} as const satisfies Record<string, OpcionFormato>

export type IdFormato = keyof typeof FORMATO
