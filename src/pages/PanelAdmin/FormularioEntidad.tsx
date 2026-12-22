import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { LoaderCircle } from 'lucide-react'
import { useConsulta } from '@/hooks/useConsulta'
import { useSeo } from '@/hooks/useSeo'
import { guardarEntidad, listarEntidades, listarTiposEntidad, type DatosEntidad } from '@/api/adminService'
import { mensajeDeError } from '@/api/authService'
import { CATEGORIAS } from '@/constants/reportes'
import { CORREO_VALIDO } from '@/lib/validacion'
import { botonClases } from '@/components/ui/boton'
import { CampoTexto } from '@/components/autenticacion/Campos'
import { EncabezadoPagina } from '@/components/panel/EncabezadoPagina'
import { ErrorCarga, Esqueleto } from '@/components/panel/EstadoVacio'

/** Tipos de la plataforma anterior; se suman los de la tabla `tipo_entidad`. */
const TIPOS_BASE = ['Secretaría Municipal', 'Empresa de Servicios Públicos', 'Entidad Gubernamental', 'Empresa de Transporte', 'Otro']

type Errores = Partial<Record<'nombre' | 'tipo' | 'correo' | 'categorias' | 'usuario', string>>

export function FormularioEntidad() {
  const { id } = useParams()
  const editando = id !== undefined
  useSeo({ titulo: editando ? 'Editar entidad' : 'Nueva entidad' })
  const entidades = useConsulta(() => listarEntidades(), [])
  const tipos = useConsulta(() => listarTiposEntidad(), [])
  const existente = editando ? (entidades.datos ?? []).find((e) => e.id_entidad === Number(id)) : undefined

  if (entidades.error) return <ErrorCarga alReintentar={() => void entidades.recargar()} texto="No pudimos cargar la entidad." />
  if (editando && entidades.cargando) return <Esqueleto className="mx-auto h-96 max-w-3xl" />
  if (editando && !existente) {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-linea bg-white p-6 text-center">
        <p className="font-bold">No encontramos esta entidad</p>
        <Link to="/panel/admin/entidades" className={botonClases('marea', 'mt-4')}>Volver a entidades</Link>
      </div>
    )
  }

  const opcionesTipo = [...new Set([...TIPOS_BASE, ...(tipos.datos ?? []), ...(existente ? [existente.tipo_entidad] : [])])]
  return (
    <Formulario
      key={existente?.id_entidad ?? 'nueva'}
      idEntidad={existente?.id_entidad}
      tipos={opcionesTipo}
      inicial={{
        nombre_entidad: existente?.nombre_entidad ?? '',
        tipo_entidad: existente?.tipo_entidad ?? '',
        correo_contacto: existente?.correo_contacto ?? '',
        telefono_contacto: existente?.telefono_contacto ?? '',
        direccion_oficina: existente?.direccion_oficina ?? '',
        estado: existente?.estado === 'inactivo' ? 'inactivo' : 'activo',
        categorias_asignadas: existente?.categorias_asignadas ?? [],
        correoUsuario: existente?.usuario?.correo ?? '',
      }}
    />
  )
}

function Formulario({ idEntidad, tipos, inicial }: { idEntidad?: number; tipos: string[]; inicial: DatosEntidad }) {
  const navegar = useNavigate()
  const [datos, setDatos] = useState<DatosEntidad>(inicial)
  const [errores, setErrores] = useState<Errores>({})
  const [guardando, setGuardando] = useState(false)
  const campo = (c: keyof DatosEntidad) => (e: React.ChangeEvent<HTMLInputElement>) => setDatos({ ...datos, [c]: e.target.value })
  const alternarCategoria = (cid: string) =>
    setDatos({ ...datos, categorias_asignadas: datos.categorias_asignadas.includes(cid) ? datos.categorias_asignadas.filter((c) => c !== cid) : [...datos.categorias_asignadas, cid] })

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const nuevos: Errores = {}
    if (!datos.nombre_entidad.trim()) nuevos.nombre = 'Escribe el nombre de la entidad.'
    if (!datos.tipo_entidad) nuevos.tipo = 'Elige el tipo de entidad.'
    if (!CORREO_VALIDO.test(datos.correo_contacto.trim())) nuevos.correo = 'Escribe un correo de contacto válido.'
    if (datos.correoUsuario.trim() && !CORREO_VALIDO.test(datos.correoUsuario.trim())) nuevos.usuario = 'Revisa el correo del usuario.'
    if (!datos.categorias_asignadas.length) nuevos.categorias = 'Elige al menos una categoría: la entidad solo recibe reportes de las categorías marcadas.'
    setErrores(nuevos)
    if (Object.keys(nuevos).length) {
      e.currentTarget.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      return
    }
    setGuardando(true)
    try {
      const { aviso } = await guardarEntidad(datos, idEntidad)
      toast.success(idEntidad ? 'Entidad actualizada' : 'Entidad creada', { description: aviso })
      navegar('/panel/admin/entidades')
    } catch (err) {
      toast.error('No pudimos guardar la entidad', { description: mensajeDeError(err) })
      setGuardando(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <EncabezadoPagina titulo={idEntidad ? 'Editar entidad' : 'Nueva entidad'} descripcion="La entidad recibirá los reportes de las categorías que marques." />
      <form onSubmit={enviar} noValidate className="space-y-5">
        <section className="space-y-5 rounded-xl border border-linea bg-white p-5 sm:p-6">
          <CampoTexto etiqueta="Nombre de la entidad" placeholder="Ej.: EPSA, Energía del Pacífico" value={datos.nombre_entidad} onChange={campo('nombre_entidad')} error={errores.nombre} />
          <div>
            <label htmlFor="tipo" className="block font-semibold">Tipo de entidad</label>
            <select id="tipo" value={datos.tipo_entidad} onChange={(e) => setDatos({ ...datos, tipo_entidad: e.target.value })} aria-invalid={Boolean(errores.tipo)} className="mt-2 h-12 w-full rounded-xl border border-linea bg-white px-4 focus-visible:border-marea aria-[invalid=true]:border-senal">
              <option value="">Elige un tipo</option>
              {tipos.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            {errores.tipo && <p className="mt-1.5 text-sm text-senal-700">{errores.tipo}</p>}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <CampoTexto etiqueta="Correo de contacto" type="email" placeholder="contacto@entidad.gov.co" value={datos.correo_contacto} onChange={campo('correo_contacto')} error={errores.correo} />
            <CampoTexto etiqueta="Teléfono (opcional)" type="tel" placeholder="+57 300 123 4567" value={datos.telefono_contacto} onChange={campo('telefono_contacto')} />
          </div>
          <CampoTexto etiqueta="Dirección de la oficina (opcional)" placeholder="Calle 1 # 2-3, Buenaventura" value={datos.direccion_oficina} onChange={campo('direccion_oficina')} />
          <div>
            <CampoTexto etiqueta="Correo del usuario que gestionará la entidad (opcional)" type="email" placeholder="usuario@correo.com" value={datos.correoUsuario} onChange={campo('correoUsuario')} error={errores.usuario} />
            <p className="mt-1.5 text-sm text-pizarra">Debe ser una cuenta ya registrada; pasará a tener rol de entidad.</p>
          </div>
          <fieldset>
            <legend className="font-semibold">Estado</legend>
            <div className="mt-2 flex gap-4">
              {(['activo', 'inactivo'] as const).map((v) => (
                <label key={v} className="flex items-center gap-2">
                  <input type="radio" name="estado" value={v} checked={datos.estado === v} onChange={() => setDatos({ ...datos, estado: v })} className="size-4 accent-marea" />
                  {v === 'activo' ? 'Activa' : 'Inactiva'}
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <fieldset className="rounded-xl border border-linea bg-white p-5 sm:p-6" aria-invalid={Boolean(errores.categorias)} aria-describedby={errores.categorias ? 'error-categorias' : undefined}>
          <legend className="sr-only">Categorías que atiende</legend>
          <p className="font-bold" aria-hidden>Categorías que atiende</p>
          <p className="mt-0.5 text-sm text-pizarra">Seleccionadas: {datos.categorias_asignadas.length} de {CATEGORIAS.length}</p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {CATEGORIAS.map((c) => (
              <li key={c.id}>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-linea p-3 hover:bg-niebla/60 has-checked:border-marea has-checked:bg-marea/5">
                  <input type="checkbox" checked={datos.categorias_asignadas.includes(c.id)} onChange={() => alternarCategoria(c.id)} className="mt-0.5 size-4 shrink-0 accent-marea" />
                  <span>
                    <span className="block font-semibold">{c.nombre}</span>
                    <span className="block text-sm text-pizarra">{c.descripcion}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {errores.categorias && <p id="error-categorias" className="mt-3 text-sm text-senal-700" role="alert">{errores.categorias}</p>}
        </fieldset>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link to="/panel/admin/entidades" className={botonClases('contorno')}>Cancelar</Link>
          <button type="submit" disabled={guardando} className={botonClases('marea', 'sm:min-w-48')}>
            {guardando && <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
            {guardando ? 'Guardando…' : idEntidad ? 'Guardar cambios' : 'Crear entidad'}
          </button>
        </div>
      </form>
    </div>
  )
}
