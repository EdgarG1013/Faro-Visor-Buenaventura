/** Error al preparar la foto; su mensaje ya está listo para mostrar. */
export class ErrorFoto extends Error {}

/**
 * Recorta una foto al cuadrado (centrada) y la reduce a `tamano` px en WebP.
 * Respeta la orientación de las fotos del celular. Una foto de 4 MB queda en
 * unos 30-60 KB, suficiente para un avatar.
 */
export async function prepararFotoPerfil(archivo: File, tamano = 512): Promise<File> {
  let imagen: ImageBitmap
  try {
    imagen = await createImageBitmap(archivo, { imageOrientation: 'from-image' })
  } catch {
    throw new ErrorFoto('No pudimos leer la foto. Usa una imagen JPG, PNG o WEBP.')
  }
  const lado = Math.min(imagen.width, imagen.height)
  const lienzo = document.createElement('canvas')
  const final = Math.min(tamano, lado)
  lienzo.width = final
  lienzo.height = final
  const contexto = lienzo.getContext('2d')
  if (!contexto) throw new ErrorFoto('Tu navegador no permite procesar la foto.')
  contexto.imageSmoothingQuality = 'high'
  contexto.drawImage(imagen, (imagen.width - lado) / 2, (imagen.height - lado) / 2, lado, lado, 0, 0, final, final)
  imagen.close()
  const blob = await new Promise<Blob | null>((resolver) => lienzo.toBlob(resolver, 'image/webp', 0.85))
  if (!blob) throw new ErrorFoto('No pudimos procesar la foto.')
  return new File([blob], 'perfil.webp', { type: 'image/webp' })
}
