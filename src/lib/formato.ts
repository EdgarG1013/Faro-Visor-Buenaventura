const fechaCorta = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
const fechaHora = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
const relativo = new Intl.RelativeTimeFormat('es-CO', { numeric: 'auto' })

export const formatearFecha = (iso: string) => fechaCorta.format(new Date(iso))
export const formatearFechaHora = (iso: string) => fechaHora.format(new Date(iso))

/** "hace 3 horas", "ayer", "hace 2 semanas"; pasado un mes muestra la fecha. */
export function haceCuanto(iso: string): string {
  const segundos = (new Date(iso).getTime() - Date.now()) / 1000
  const pasos: [Intl.RelativeTimeFormatUnit, number][] = [
    ['second', 60],
    ['minute', 60],
    ['hour', 24],
    ['day', 7],
    ['week', 4.35],
  ]
  let valor = segundos
  for (const [unidad, limite] of pasos) {
    if (Math.abs(valor) < limite) return relativo.format(Math.round(valor), unidad)
    valor /= limite
  }
  return formatearFecha(iso)
}

export function formatearTamano(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
}

/** Número de caso visible, igual que en la plataforma anterior. */
export const numeroCaso = (id: number) => `CASO-${id}`
