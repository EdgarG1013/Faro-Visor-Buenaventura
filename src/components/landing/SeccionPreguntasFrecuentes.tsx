import { Plus } from 'lucide-react'

const PREGUNTAS = [
  {
    pregunta: '¿Tiene algún costo?',
    respuesta: 'No. Hacer reportes y seguirlos es gratis para todas las personas.',
  },
  {
    pregunta: '¿Necesito crear una cuenta?',
    respuesta:
      'Sí. La cuenta te permite seguir tus reportes y recibir avisos cuando cambian de estado. Puedes registrarte con tu correo o entrar con tu cuenta de Google.',
  },
  {
    pregunta: '¿Qué necesito para hacer un reporte?',
    respuesta:
      'Una descripción corta del problema y su ubicación en el mapa. Una foto ayuda mucho a que la entidad lo entienda y lo atienda más rápido.',
  },
  {
    pregunta: '¿Qué pasa si cierran mi reporte y el problema sigue?',
    respuesta:
      'Revisa la respuesta de la entidad en el detalle del reporte. Mientras el cierre no se apruebe, el caso sigue abierto para revisión.',
  },
  {
    pregunta: '¿Puedo reportar una emergencia?',
    respuesta:
      'No. Esta plataforma es para problemas que pueden esperar unos días. Si hay riesgo para la vida o un delito en curso, llama a la línea única de emergencias 123.',
  },
]

export function SeccionPreguntasFrecuentes() {
  return (
    <section id="preguntas" className="mx-auto max-w-3xl px-4 pb-24 sm:px-6">
      <h2 className="subtitular text-[clamp(2rem,4.2vw,3rem)]">Preguntas frecuentes</h2>
      <div className="mt-10 border-b border-linea">
        {PREGUNTAS.map(({ pregunta, respuesta }) => (
          <details key={pregunta} className="group border-t border-linea">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-bold [&::-webkit-details-marker]:hidden">
              {pregunta}
              <Plus
                className="size-6 shrink-0 text-pacifico-700 transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none"
                aria-hidden
              />
            </summary>
            <p className="max-w-[65ch] pb-6 text-pizarra">{respuesta}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
