import { createElement } from 'react'
import { pdf } from '@react-pdf/renderer'
import logoFaroSvg from '@/assets/marca/faro-visor-color.svg?url'
import { numeroCaso } from '@/lib/formato'
import { DocumentoOficio } from './DocumentoOficio'
import { imagenComoPng } from './imagenes'
import type { DatosOficio } from './tipos'

let logoFaro: Promise<string | null> | null = null

/** Genera el PDF del oficio (en el navegador) como archivo listo para subir. */
export async function generarOficioPdf(datos: DatosOficio): Promise<File> {
  logoFaro ??= imagenComoPng(logoFaroSvg, 700)
  const [logo, logoEntidad, firma] = await Promise.all([logoFaro, imagenComoPng(datos.entidad.logo, 300), imagenComoPng(datos.firma.imagen, 600)])
  const documento = createElement(DocumentoOficio, {
    datos: { ...datos, entidad: { ...datos.entidad, logo: logoEntidad }, firma: { ...datos.firma, imagen: firma } },
    logoFaro: logo,
  })
  // `pdf()` espera un <Document>; DocumentoOficio lo devuelve
  const blob = await pdf(documento as Parameters<typeof pdf>[0]).toBlob()
  return new File([blob], `Oficio-${numeroCaso(datos.caso)}.pdf`, { type: 'application/pdf' })
}
