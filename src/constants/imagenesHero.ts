import faro from '@/assets/hero/faro.webp'
import atardecer from '@/assets/hero/atardecer.webp'
import puente from '@/assets/hero/puente.webp'
import bahia from '@/assets/hero/bahia.webp'

export interface ImagenHero {
  src: string
  /** Crédito obligatorio por licencia; las imágenes del superadmin no lo llevan. */
  credito?: { autor: string; licencia: string; urlArchivo: string; urlLicencia: string }
}

/**
 * Fotos de Buenaventura por defecto (Wikimedia Commons, licencias libres).
 * Se usan solo cuando el superadministrador no ha cargado imágenes de tipo
 * `landing_hero` en `configuracion_imagenes`.
 */
export const IMAGENES_HERO_DEFECTO: ImagenHero[] = [
  {
    src: faro,
    credito: {
      autor: 'ShaunM',
      licencia: 'CC BY-SA 2.5',
      urlArchivo: 'https://commons.wikimedia.org/wiki/File:Faro_Buenaventura_Colombia.jpg',
      urlLicencia: 'https://creativecommons.org/licenses/by-sa/2.5/',
    },
  },
  {
    src: atardecer,
    credito: {
      autor: 'Iijjccoo',
      licencia: 'CC BY-SA 3.0',
      urlArchivo: 'https://commons.wikimedia.org/wiki/File:Colombia_Buenaventura_avond.JPG',
      urlLicencia: 'https://creativecommons.org/licenses/by-sa/3.0/',
    },
  },
  {
    src: puente,
    credito: {
      autor: 'Diaz.darly',
      licencia: 'CC BY-SA 4.0',
      urlArchivo: 'https://commons.wikimedia.org/wiki/File:Puente_de_los_Nayeros_Buenaventura_2023.jpg',
      urlLicencia: 'https://creativecommons.org/licenses/by-sa/4.0/',
    },
  },
  {
    src: bahia,
    credito: {
      autor: 'Ngo Toure',
      licencia: 'CC BY-SA 4.0',
      urlArchivo:
        'https://commons.wikimedia.org/wiki/File:Vista_Desde_lo_alto_de_la_Calle_Primera_Hacia_el_Barrio_San_Jos%C3%A9_Bah%C3%ADa_de_buenaventura_valle_del_cauca,_Colombia.jpg',
      urlLicencia: 'https://creativecommons.org/licenses/by-sa/4.0/',
    },
  },
]
