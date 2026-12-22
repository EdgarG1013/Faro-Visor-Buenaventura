/**
 * Exportación a CSV pensada para Excel en español: separador ";", BOM UTF-8
 * para las tildes y decimales con coma. Los textos que empiezan con =, +, -
 * o @ se anteponen con un apóstrofo para que Excel no los ejecute como
 * fórmula (los títulos los escribe la ciudadanía).
 */
const celda = (valor: unknown): string => {
  if (valor === null || valor === undefined) return ''
  let texto = typeof valor === 'number' ? new Intl.NumberFormat('es-CO', { useGrouping: false, maximumFractionDigits: 1 }).format(valor) : String(valor)
  if (typeof valor === 'string' && /^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`
  return /[";\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto
}

export function aCsv(filas: unknown[][]): string {
  return filas.map((fila) => fila.map(celda).join(';')).join('\r\n')
}

export function descargarCsv(nombreArchivo: string, filas: unknown[][]) {
  const blob = new Blob(['﻿' + aCsv(filas)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombreArchivo
  document.body.append(enlace)
  enlace.click()
  enlace.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** "Invias S.A." → "invias-s-a" (para nombres de archivo). */
export const comoSlug = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
