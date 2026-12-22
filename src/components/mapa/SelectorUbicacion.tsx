import 'leaflet/dist/leaflet.css'
import { useEffect, useState } from 'react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { LoaderCircle, LocateFixed } from 'lucide-react'
import { CAPA_BASE, CENTRO_BUENAVENTURA, ZOOM_CIUDAD, iconoPin } from './base'

export interface Coordenadas {
  lat: number
  lng: number
}

interface SelectorUbicacionProps {
  valor: Coordenadas | null
  alCambiar: (coordenadas: Coordenadas, direccionSugerida?: string) => void
}

/** Dirección aproximada a partir de coordenadas (Nominatim de OpenStreetMap, como en la versión anterior). */
async function buscarDireccion({ lat, lng }: Coordenadas): Promise<string | undefined> {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&accept-language=es`)
    if (!r.ok) return undefined
    const d = await r.json()
    const a = d.address ?? {}
    const partes = [a.road && [a.road, a.house_number].filter(Boolean).join(' '), a.neighbourhood || a.suburb || a.quarter].filter(Boolean)
    return partes.length ? `${partes.join(', ')}, Buenaventura` : d.display_name
  } catch {
    return undefined
  }
}

function CapturaToques({ alElegir }: { alElegir: (c: Coordenadas) => void }) {
  useMapEvents({ click: (e) => alElegir({ lat: e.latlng.lat, lng: e.latlng.lng }) })
  return null
}

function Recentrar({ valor }: { valor: Coordenadas | null }) {
  const mapa = useMap()
  useEffect(() => {
    if (valor) mapa.flyTo([valor.lat, valor.lng], Math.max(mapa.getZoom(), 16), { duration: 0.5 })
  }, [valor, mapa])
  return null
}

/** Mapa para marcar el punto exacto del problema: tocando el mapa o con la ubicación del celular. */
export function SelectorUbicacion({ valor, alCambiar }: SelectorUbicacionProps) {
  const [localizando, setLocalizando] = useState(false)
  const [errorUbicacion, setErrorUbicacion] = useState('')

  const elegir = async (c: Coordenadas) => {
    alCambiar(c)
    const direccion = await buscarDireccion(c)
    if (direccion) alCambiar(c, direccion)
  }

  const usarMiUbicacion = () => {
    setErrorUbicacion('')
    if (!navigator.geolocation) {
      setErrorUbicacion('Tu navegador no permite obtener la ubicación. Marca el punto en el mapa.')
      return
    }
    setLocalizando(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocalizando(false)
        void elegir({ lat: pos.coords.latitude, lng: pos.coords.longitude })
      },
      () => {
        setLocalizando(false)
        setErrorUbicacion('No pudimos obtener tu ubicación. Revisa el permiso de ubicación o marca el punto en el mapa.')
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  return (
    <div>
      <div className="relative isolate overflow-hidden rounded-xl border border-linea">
        <MapContainer
          center={valor ? [valor.lat, valor.lng] : CENTRO_BUENAVENTURA}
          zoom={valor ? 16 : ZOOM_CIUDAD}
          className="h-72 w-full sm:h-80"
          scrollWheelZoom={false}
        >
          <TileLayer url={CAPA_BASE.url} attribution={CAPA_BASE.atribucion} />
          <CapturaToques alElegir={(c) => void elegir(c)} />
          <Recentrar valor={valor} />
          {valor && <Marker position={[valor.lat, valor.lng]} icon={iconoPin} />}
        </MapContainer>
        <button
          type="button"
          onClick={usarMiUbicacion}
          disabled={localizando}
          className="absolute top-3 right-3 z-[400] inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-marea shadow-md hover:bg-niebla disabled:opacity-70"
        >
          {localizando ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <LocateFixed className="size-4" aria-hidden />}
          {localizando ? 'Buscando…' : 'Usar mi ubicación'}
        </button>
      </div>
      <p className="mt-2 text-sm text-pizarra">
        {valor ? 'Punto marcado. Toca otro lugar del mapa para moverlo.' : 'Toca el mapa en el lugar exacto del problema.'}
      </p>
      {errorUbicacion && (
        <p className="mt-1 text-sm text-senal-700" role="alert">
          {errorUbicacion}
        </p>
      )}
    </div>
  )
}
