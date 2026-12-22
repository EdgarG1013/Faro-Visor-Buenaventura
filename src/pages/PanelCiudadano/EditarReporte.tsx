import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { useSesion } from '@/hooks/useSesion'
import { useConsulta } from '@/hooks/useConsulta'
import { useSeo } from '@/hooks/useSeo'
import { actualizarReporte, obtenerReporte, type DatosReporte } from '@/api/reporteService'
import { eliminarAdjunto, listarAdjuntos } from '@/api/adjuntoService'
import { mensajeDeError } from '@/api/authService'
import type { Adjunto } from '@/types/database'
import { puedeEditar } from '@/constants/estados'
import { numeroCaso } from '@/lib/formato'
import { botonClases } from '@/components/ui/boton'
import { EncabezadoPagina } from '@/components/ciudadano/EncabezadoPagina'
import { FormularioReporte } from '@/components/ciudadano/FormularioReporte'
import { GaleriaEvidencias } from '@/components/ciudadano/GaleriaEvidencias'
import { ErrorCarga, Esqueleto } from '@/components/ciudadano/EstadoVacio'

export function EditarReporte() {
  const { id } = useParams()
  const idReporte = Number(id)
  useSeo({ titulo: `Editar ${numeroCaso(idReporte)}` })
  const { usuario } = useSesion()
  const navegar = useNavigate()
  const reporte = useConsulta(() => obtenerReporte(idReporte), [idReporte])
  const adjuntos = useConsulta(() => listarAdjuntos(idReporte), [idReporte])
  const [enviando, setEnviando] = useState(false)
  const [quitando, setQuitando] = useState<number | null>(null)

  if (reporte.error) return <ErrorCarga alReintentar={() => void reporte.recargar()} texto="No pudimos cargar el reporte." />
  if (reporte.cargando || !reporte.datos) {
    if (!reporte.cargando && !reporte.datos) return <Navigate to="/panel/reportes" replace />
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Esqueleto className="h-10 w-64" />
        <Esqueleto className="h-80" />
      </div>
    )
  }

  const r = reporte.datos
  if (r.id_usuario !== usuario!.id || !puedeEditar(r.estado)) {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-linea bg-white p-6 text-center">
        <p className="font-bold">Este reporte ya no se puede editar</p>
        <p className="mt-1 text-pizarra">Solo se pueden cambiar los reportes registrados o en revisión, antes de que la entidad empiece a trabajar.</p>
        <Link to={`/panel/reportes/${r.id_reporte}`} className={botonClases('marea', 'mt-5')}>
          Volver al reporte
        </Link>
      </div>
    )
  }

  const quitar = async (a: Adjunto) => {
    setQuitando(a.id_adjunto)
    try {
      await eliminarAdjunto(a)
      await adjuntos.recargar()
      toast.success('Evidencia quitada')
    } catch (e) {
      toast.error('No pudimos quitar la evidencia', { description: mensajeDeError(e) })
    } finally {
      setQuitando(null)
    }
  }

  const guardar = async (datos: DatosReporte, archivos: File[]) => {
    setEnviando(true)
    try {
      const { archivosFallidos } = await actualizarReporte(r.id_reporte, usuario!.id, datos, archivos)
      toast.success('Cambios guardados', { description: archivosFallidos ? `${archivosFallidos} archivo(s) no se pudieron subir.` : undefined })
      navegar(`/panel/reportes/${r.id_reporte}`, { replace: true })
    } catch (e) {
      toast.error('No pudimos guardar los cambios', { description: mensajeDeError(e) })
      setEnviando(false)
    }
  }

  const existentes = adjuntos.datos ?? []

  return (
    <div className="mx-auto max-w-3xl">
      <EncabezadoPagina titulo={`Editar ${numeroCaso(r.id_reporte)}`} descripcion="Puedes corregir el reporte mientras no haya empezado su atención." />
      <FormularioReporte
        inicial={{ titulo: r.titulo ?? '', descripcion: r.descripcion ?? '', categoria: r.categoria ?? '', direccion: r.direccion ?? '', lat: r.ubicacion_lat, lng: r.ubicacion_lng }}
        textoEnviar="Guardar cambios"
        textoEnviando="Guardando…"
        enviando={enviando}
        cantidadExistentes={existentes.length}
        evidenciasExistentes={existentes.length > 0 && <GaleriaEvidencias adjuntos={existentes} alQuitar={(a) => void quitar(a)} quitando={quitando} />}
        alEnviar={guardar}
        alCancelar={() => navegar(`/panel/reportes/${r.id_reporte}`)}
      />
    </div>
  )
}
