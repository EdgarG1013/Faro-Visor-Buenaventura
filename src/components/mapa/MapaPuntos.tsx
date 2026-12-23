import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import L from 'leaflet'
import { BadgeCheck } from 'lucide-react'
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
  descripcion?: string | null
  /** Confirmaciones de otros ciudadanos. */
  validaciones?: number
  /** Si se indica, la ventana del punto enlaza al detalle. */
  enlace?: string
  /** Texto del enlace (por defecto, "Ver caso"). */
  textoEnlace?: string
  /** Estado de navegación del enlace (p. ej. a dónde volver tras iniciar sesión). */
  estadoEnlace?: unknown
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
  /** Con esto, la ventana de cada punto tiene "Ver detalles" (abre la ficha del reporte). */
  alVerDetalles?: (id: number) => void
}

/** Ventana de un punto: categoría, estado, título, descripción, confirmaciones y acceso al detalle. */
function ContenidoPopup({ punto: p, alVerDetalles }: { punto: PuntoEnMapa; alVerDetalles?: (id: number) => void }) {
  const mapa = useMap()
  const grupo = GRUPOS[grupoDe(p.estado)]
  return (
    <div className="font-sans text-sm text-marea">
      <div className="flex flex-wrap items-center gap-1.5">
        {p.categoria && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-pizarra">
            <span className="size-2.5 rounded-full" style={{ background: p.color }} aria-hidden />
            {p.categoria}
          </span>
        )}
        <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${grupo.insignia}`}>{grupo.etiqueta}</span>
      </div>
      <div className="mt-2 text-base leading-snug font-bold">{p.titulo}</div>
      {p.descripcion && <div className="mt-1 line-clamp-3 leading-relaxed text-pizarra">{p.descripcion}</div>}
      {!!p.validaciones && (
        <div className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-pacifico-700">
          <BadgeCheck className="size-3.5" aria-hidden />
          {p.validaciones === 1 ? '1 vecino lo confirma' : `${p.validaciones} vecinos lo confirman`}
        </div>
      )}
      {alVerDetalles ? (
        <button
          type="button"
          onClick={() => {
            mapa.closePopup()
            alVerDetalles(p.id)
          }}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-marea px-4 py-2 text-sm font-semibold text-white hover:bg-marea-800"
        >
          Ver detalles
        </button>
      ) : (
        p.enlace && (
          <Link to={p.enlace} state={p.estadoEnlace} className="mt-3 flex w-full items-center justify-center rounded-full bg-marea px-4 py-2 text-center text-sm font-semibold !text-white hover:bg-marea-800">
            {p.textoEnlace ?? 'Ver caso'}
          </Link>
        )
      )}
    </div>
  )
}

/** Mapa de Buenaventura con reportes. */
export function MapaPuntos({ puntos, className, interactivo = true, posicionZoom = 'topleft', alVerDetalles }: MapaPuntosProps) {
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
            <Popup minWidth={250} maxWidth={300} autoPanPaddingTopLeft={[16, 150]} autoPanPaddingBottomRight={[16, 90]}>
              <ContenidoPopup punto={p} alVerDetalles={alVerDetalles} />
            </Popup>
          )}
        </Marker>
      ))}
    </MapContainer>
  )
}
