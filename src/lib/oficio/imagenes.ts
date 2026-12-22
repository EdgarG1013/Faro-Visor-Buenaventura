/**
 * Convierte una imagen (URL, SVG o WebP) en PNG como data URL, porque el PDF
 * solo admite PNG y JPG. Devuelve null si no se puede cargar (p. ej. el
 * servidor de la imagen no permite leerla desde otro dominio).
 */
export async function imagenComoPng(url: string | null, ladoMaximo = 600): Promise<string | null> {
  if (!url) return null
  if (url.startsWith('data:image/png') || url.startsWith('data:image/jpeg')) return url
  try {
    const imagen = new Image()
    imagen.crossOrigin = 'anonymous'
    imagen.decoding = 'async'
    await new Promise<void>((resolver, rechazar) => {
      imagen.onload = () => resolver()
      imagen.onerror = () => rechazar(new Error('No se pudo cargar la imagen'))
      imagen.src = url
    })
    const ancho = imagen.naturalWidth || 600
    const alto = imagen.naturalHeight || 200
    const escala = Math.min(1, ladoMaximo / Math.max(ancho, alto))
    const lienzo = document.createElement('canvas')
    lienzo.width = Math.round(ancho * escala)
    lienzo.height = Math.round(alto * escala)
    lienzo.getContext('2d')?.drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
    return lienzo.toDataURL('image/png')
  } catch {
    return null
  }
}

/** data URL → Blob (para subir la imagen de la firma). */
export async function dataUrlABlob(dataUrl: string): Promise<Blob> {
  return (await fetch(dataUrl)).blob()
}
