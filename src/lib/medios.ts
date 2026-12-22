import type { TipoAdjunto } from '@/types/database'

export type TipoMedio = 'imagen' | 'video' | 'pdf' | 'otro'

const EXTENSIONES: Record<string, TipoMedio> = {
  jpg: 'imagen', jpeg: 'imagen', png: 'imagen', gif: 'imagen', webp: 'imagen', avif: 'imagen', heic: 'imagen',
  mp4: 'video', mov: 'video', webm: 'video', m4v: 'video', ogv: 'video',
  pdf: 'pdf',
}

/** Extensión del archivo de una URL, sin parámetros. */
export function extensionDe(url: string): string {
  const ruta = url.split(/[?#]/)[0]
  const nombre = ruta.slice(ruta.lastIndexOf('/') + 1)
  return nombre.includes('.') ? nombre.slice(nombre.lastIndexOf('.') + 1).toLowerCase() : ''
}

/**
 * Tipo real del archivo. Se decide por la extensión porque la plataforma
 * anterior guardó casi todos los adjuntos como `documento`, aunque fueran
 * fotos o videos. El tipo declarado solo se usa si no hay extensión conocida.
 */
export function tipoDeMedio(url: string, declarado?: TipoAdjunto | null): TipoMedio {
  const porExtension = EXTENSIONES[extensionDe(url)]
  if (porExtension) return porExtension
  if (declarado === 'foto') return 'imagen'
  if (declarado === 'video') return 'video'
  return 'otro'
}

/** Nombre legible del archivo a partir de su URL. */
export function nombreArchivo(url: string): string {
  const ruta = decodeURIComponent(url.split(/[?#]/)[0])
  return ruta.slice(ruta.lastIndexOf('/') + 1) || 'archivo'
}

/**
 * URL que fuerza la descarga. Supabase Storage la acepta con `?download=`;
 * para otros orígenes se devuelve la URL original.
 */
export function urlDescarga(url: string, nombre = nombreArchivo(url)): string {
  if (!url.includes('/storage/v1/object/public/')) return url
  return `${url}${url.includes('?') ? '&' : '?'}download=${encodeURIComponent(nombre)}`
}

export const ETIQUETA_MEDIO: Record<TipoMedio, string> = { imagen: 'Foto', video: 'Video', pdf: 'PDF', otro: 'Archivo' }
