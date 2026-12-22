import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import L from 'leaflet'
import { MapContainer, Marker, Popup, TileLayer, ZoomControl, useMap } from 'react-leaflet'
import type { EstadoReporte } from '@/types/database'
import { GRUPOS, grupoDe } from '@/constants/estados'
import { CAPA_BASE, CENTRO_BUENAVENTURA, ZOOM_CIUDAD, iconoPunto } from './base'

export interface PuntoEnMapa {
  id: number
  lat: number
  lng: number
  titulo: string
  estado: EstadoReporte
  /** Color del marcador (el de su categoría, como en la plataforma anterior). */
  color: string
  categoria?: string
  /** Si se indica, la ventana del punto enlaza al detalle. */
  enlace?: string
}

/** Encuadra los puntos solo cuando cambia el conjunto (no en cada render). */
function AjustarVista({ puntos }: { puntos: PuntoEnMapa[] }) {
  const mapa = useMap()
  const firma = puntos.map((p) => p.id).join(',')
  const anterior = useRef<string | null>(null)
  useEffect(() => {
    if (anterior.current === firma) return
    anterior.current = firma
    if (puntos.length === 1) mapa.setView([puntos[0].lat, puntos[0].lng], 16)
    else if (puntos.length > 1) mapa.fitBounds(L.latLngBounds(puntos.map((p) => [p.lat, p.lng])), { padding: [48, 48], maxZoom: 16 })
  }, [firma, puntos, mapa])
  return null
}

/** Recalcula el tamaño del mapa cuando cambia el de su contenedor (p. ej. al entrar en pantalla completa). */
function SeguirTamano() {
  const mapa = useMap()
  useEffect(() => {
    const observador = new ResizeObserver(() => mapa.invalidateSize())
    observador.observe(mapa.getContainer())
    return () => observador.disconnect()
  }, [mapa])
  return null
}

interface MapaPuntosProps {
  puntos: PuntoEnMapa[]
  className?: string
  interactivo?: boolean
  /** Posición de los botones de acercar y alejar. */
  posicionZoom?: L.ControlPosition
}

/** Mapa de Buenaventura con reportes. */
export function MapaPuntos({ puntos, className, interactivo = true, posicionZoom = 'topleft' }: MapaPuntosProps) {
  return (
    <MapContainer
      center={CENTRO_BUENAVENTURA}
      zoom={ZOOM_CIUDAD}
      className={className}
      scrollWheelZoom={interactivo}
      dragging={interactivo}
      zoomControl={false}
      doubleClickZoom={interactivo}
    >
      <TileLayer url={CAPA_BASE.url} attribution={CAPA_BASE.atribucion} />
      {interactivo && <ZoomControl position={posicionZoom} />}
      <AjustarVista puntos={puntos} />
      <SeguirTamano />
      {puntos.map((p) => (
        <Marker key={p.id} position={[p.lat, p.lng]} icon={iconoPunto(p.color, !interactivo)}>
          {interactivo && (
            <Popup>
              <p className="!m-0 font-sans font-bold text-marea">{p.titulo}</p>
              {p.categoria && <p className="!mt-1 !mb-0 font-sans text-pizarra">{p.categoria}</p>}
              <span className={`mt-2 inline-block rounded-full border px-2 py-0.5 font-sans text-xs font-semibold ${GRUPOS[grupoDe(p.estado)].insignia}`}>
                {GRUPOS[grupoDe(p.estado)].etiqueta}
              </span>
              {p.enlace && (
                <Link to={p.enlace} className="mt-2 block font-sans font-semibold !text-pacifico-700">
                  Ver detalle
                </Link>
              )}
            </Popup>
          )}
        </Marker>
      ))}
    </MapContainer>
  )
}
