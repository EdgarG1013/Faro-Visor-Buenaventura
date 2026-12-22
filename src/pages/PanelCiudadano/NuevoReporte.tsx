import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { useSesion } from '@/hooks/useSesion'
import { useSeo } from '@/hooks/useSeo'
import { crearReporte, type DatosReporte } from '@/api/reporteService'
import { mensajeDeError } from '@/api/authService'
import { numeroCaso } from '@/lib/formato'
import { EncabezadoPagina } from '@/components/ciudadano/EncabezadoPagina'
import { FormularioReporte } from '@/components/ciudadano/FormularioReporte'

export function NuevoReporte() {
  useSeo({ titulo: 'Nuevo reporte' })
  const { usuario } = useSesion()
  const navegar = useNavigate()
  const [enviando, setEnviando] = useState(false)

  const enviar = async (datos: DatosReporte, archivos: File[]) => {
    setEnviando(true)
    const aviso = toast.loading(archivos.length ? `Enviando el reporte y ${archivos.length} archivo(s)…` : 'Enviando el reporte…')
    try {
      const { reporte, archivosFallidos } = await crearReporte(usuario!.id, datos, archivos)
      toast.success(`Reporte enviado: ${numeroCaso(reporte.id_reporte)}`, {
        id: aviso,
        description: archivosFallidos
          ? `${archivosFallidos} archivo(s) no se pudieron subir. Puedes agregarlos desde "Editar".`
          : 'Te avisaremos cada vez que cambie de estado.',
      })
      navegar(`/panel/reportes/${reporte.id_reporte}`, { replace: true })
    } catch (error) {
      toast.error('No pudimos enviar el reporte', { id: aviso, description: mensajeDeError(error) })
      setEnviando(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <EncabezadoPagina titulo="Nuevo reporte" descripcion="Cuéntanos qué pasa y dónde. Toma menos de dos minutos." />
      <FormularioReporte textoEnviar="Enviar reporte" textoEnviando="Enviando…" enviando={enviando} alEnviar={enviar} alCancelar={() => navegar(-1)} />
    </div>
  )
}
