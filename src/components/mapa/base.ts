import L from 'leaflet'

/** Centro del casco urbano de Buenaventura (isla de Cascajal y continente). */
export const CENTRO_BUENAVENTURA: [number, number] = [3.8801, -77.0312]
export const ZOOM_CIUDAD = 13

/**
 * Teselas estándar de OpenStreetMap: no requieren clave y su atribución es obligatoria.
 * Si el tráfico crece, la política de uso de OSM pide pasar a un proveedor propio
 * (p. ej. CARTO o MapTiler con clave en una variable de entorno).
 */
export const CAPA_BASE = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  atribucion: '&copy; <a href="https://www.openstreetmap.org/copyright">colaboradores de OpenStreetMap</a>',
}

/** Marcador redondo con el color del estado (sin imágenes externas). */
export function iconoPunto(color: string, grande = false) {
  const tam = grande ? 26 : 18
  return L.divIcon({
    className: '',
    html: `<span style="display:block;width:${tam}px;height:${tam}px;border-radius:9999px;background:${color};border:3px solid #fff;box-shadow:0 1px 4px rgb(6 27 51 / .45)"></span>`,
    iconSize: [tam, tam],
    iconAnchor: [tam / 2, tam / 2],
    popupAnchor: [0, -tam / 2],
  })
}

/** Pin de ubicación elegida en el formulario de reporte. */
export const iconoPin = L.divIcon({
  className: '',
  html: `<svg width="34" height="44" viewBox="0 0 34 44" xmlns="http://www.w3.org/2000/svg"><path d="M17 43s15-14.3 15-26A15 15 0 0 0 2 17c0 11.7 15 26 15 26Z" fill="#FEBC37" stroke="#013A6F" stroke-width="3"/><circle cx="17" cy="17" r="6" fill="#013A6F"/></svg>`,
  iconSize: [34, 44],
  iconAnchor: [17, 43],
})
