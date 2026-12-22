import type { Adjunto, TipoAdjunto } from '@/types/database'
import { cliente } from './supabase'

/** Bucket de evidencias (mismo nombre que en la plataforma anterior). */
const BUCKET = 'resportes-multimedia'

export const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
export const TIPOS_VIDEO = ['video/mp4', 'video/quicktime', 'video/webm']
export const TIPOS_DOCUMENTO = ['application/pdf']
export const TIPOS_PERMITIDOS = [...TIPOS_IMAGEN, ...TIPOS_VIDEO, ...TIPOS_DOCUMENTO]
export const MAXIMO_ARCHIVOS = 10
export const MAXIMO_TOTAL_BYTES = 50 * 1024 * 1024

export function tipoDeArchivo(mime: string): TipoAdjunto {
  if (mime.startsWith('image/')) return 'foto'
  if (mime.startsWith('video/')) return 'video'
  return 'documento'
}

/** Sube un archivo a Storage en `idUsuario/fecha-aleatorio.ext` y devuelve su URL pública. */
export async function subirArchivo(archivo: File, idUsuario: string): Promise<{ url: string; tipo: TipoAdjunto }> {
  const extension = archivo.name.split('.').pop()?.toLowerCase() || 'bin'
  const ruta = `${idUsuario}/${Date.now()}-${Math.random().toString(36).slice(2, 12)}.${extension}`
  const almacen = cliente().storage.from(BUCKET)
  const { data, error } = await almacen.upload(ruta, archivo, { cacheControl: '3600', upsert: false })
  if (error) throw error
  const { data: publica } = almacen.getPublicUrl(data.path)
  return { url: publica.publicUrl, tipo: tipoDeArchivo(archivo.type) }
}

/** Sube varios archivos y los registra como adjuntos del reporte. Devuelve los que se subieron. */
export async function adjuntarArchivos(idReporte: number, archivos: File[], idUsuario: string) {
  const subidos = await Promise.allSettled(archivos.map((a) => subirArchivo(a, idUsuario)))
  const ok = subidos.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
  if (ok.length) {
    const { error } = await cliente()
      .from('adjunto')
      .insert(ok.map((a) => ({ id_reporte: idReporte, tipo: a.tipo, url_archivo: a.url })))
    if (error) throw error
  }
  return { subidos: ok, fallidos: archivos.length - ok.length }
}

export async function listarAdjuntos(idReporte: number): Promise<Adjunto[]> {
  const { data, error } = await cliente()
    .from('adjunto')
    .select('*')
    .eq('id_reporte', idReporte)
    .order('fecha_subida', { ascending: true })
  if (error) throw error
  return (data ?? []) as Adjunto[]
}

/** Quita el adjunto del reporte e intenta borrar el archivo de Storage. */
export async function eliminarAdjunto(adjunto: Adjunto) {
  const { error } = await cliente().from('adjunto').delete().eq('id_adjunto', adjunto.id_adjunto)
  if (error) throw error
  await borrarDeStorage(adjunto.url_archivo)
}

/** Borra el archivo si está en nuestro bucket; URLs externas (p. ej. Google) se ignoran. */
export async function borrarDeStorage(url: string | null) {
  if (!url) return
  const marcador = `/object/public/${BUCKET}/`
  const indice = url.indexOf(marcador)
  if (indice < 0) return
  await cliente().storage.from(BUCKET).remove([decodeURIComponent(url.slice(indice + marcador.length).split('?')[0])])
}
