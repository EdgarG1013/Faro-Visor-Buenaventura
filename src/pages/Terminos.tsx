import { Link } from 'react-router'
import { CorreoContacto, PaginaLegal } from '@/components/legal/PaginaLegal'

const enlace = 'font-semibold text-pacifico-700 underline'

/** Términos de servicio de Faro Visor. */
export function Terminos() {
  return (
    <PaginaLegal
      titulo="Términos de servicio"
      descripcion="Las reglas para usar Faro Visor: qué puedes esperar de la plataforma y qué esperamos de quienes la usan."
      introduccion={
        <p>
          Estos términos regulan el uso de Faro Visor Buenaventura. Al crear una cuenta o usar la plataforma aceptas estos términos
          y la <Link to="/privacidad" className={enlace}>política de privacidad</Link>. Si no estás de acuerdo, no uses la plataforma.
        </p>
      }
      secciones={[
        {
          id: 'servicio',
          titulo: 'Qué es Faro Visor',
          contenido: (
            <>
              <p>
                Faro Visor es una plataforma ciudadana para reportar problemas de la ciudad (luminarias, vías, basuras,
                alcantarillado, servicios públicos y otros), enviarlos a la entidad responsable y seguir su atención hasta el cierre.
              </p>
              <p>
                Faro Visor <strong>no reemplaza</strong> los canales oficiales de peticiones, quejas y reclamos (PQRS) de las
                entidades. La solución de cada caso y sus plazos dependen de la entidad que lo atiende.
              </p>
            </>
          ),
        },
        {
          id: 'emergencias',
          titulo: 'No es un canal de emergencias',
          contenido: (
            <p>
              No uses Faro Visor para emergencias ni situaciones que pongan en riesgo la vida o la seguridad de las personas. En esos
              casos llama a la línea única de emergencias <a href="tel:123" className={enlace}>123</a> o a los bomberos en el <a href="tel:119" className={enlace}>119</a>.
            </p>
          ),
        },
        {
          id: 'cuenta',
          titulo: 'Tu cuenta',
          contenido: (
            <ul>
              <li>Usa datos reales y mantenlos actualizados: la entidad puede necesitarlos para atender tu caso.</li>
              <li>Tu cuenta es personal. Cuida tu contraseña y no la compartas; eres responsable de lo que se haga con tu cuenta.</li>
              <li>Si crees que alguien entró a tu cuenta, cambia la contraseña desde <Link to="/recuperar-contrasena" className={enlace}>Recuperar contraseña</Link> y avísanos.</li>
            </ul>
          ),
        },
        {
          id: 'reportes',
          titulo: 'Cómo reportar',
          contenido: (
            <>
              <p>Al hacer un reporte, una confirmación o un comentario te comprometes a que:</p>
              <ul>
                <li>Sea verdadero y sobre un problema de interés público en Buenaventura.</li>
                <li>No incluya datos personales de otras personas (nombres, teléfonos, placas de vehículos) ni fotos en las que se reconozca a alguien sin su permiso.</li>
                <li>No contenga insultos, amenazas, discriminación, contenido sexual, publicidad ni información falsa.</li>
                <li>Las fotos, videos y documentos sean tuyos o tengas permiso para compartirlos.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'visibilidad',
          titulo: 'Quién ve tus reportes',
          contenido: (
            <p>
              Tus reportes aparecen en el mapa de la ciudad <strong>sin tu nombre</strong>: se ven el título, la descripción, la
              categoría, el estado y la ubicación, y para usuarios con sesión, también las fotos y videos. La entidad asignada y la
              administración ven tus datos de contacto para atender el caso. Los detalles están en la <Link to="/privacidad" className={enlace}>política de privacidad</Link>.
            </p>
          ),
        },
        {
          id: 'contenido',
          titulo: 'Tu contenido',
          contenido: (
            <p>
              Lo que publicas sigue siendo tuyo. Nos autorizas a guardarlo, mostrarlo en la plataforma (incluido el mapa público) y
              compartirlo con la entidad responsable, con el único fin de gestionar los reportes y mostrar el estado de la ciudad.
              Los testimonios que envíes al calificar un caso pueden publicarse en la página de inicio con tu nombre, después de una
              revisión.
            </p>
          ),
        },
        {
          id: 'participacion',
          titulo: 'Confirmaciones, calificaciones y respuestas',
          contenido: (
            <ul>
              <li>Puedes confirmar un reporte de otra persona una sola vez si también viste el problema. Las confirmaciones se muestran de forma anónima.</li>
              <li>Cuando un caso se cierra puedes calificar la atención o pedir que se revise de nuevo, explicando el motivo.</li>
              <li>Las entidades responden en nombre propio; sus respuestas y oficios son responsabilidad de cada entidad.</li>
            </ul>
          ),
        },
        {
          id: 'moderacion',
          titulo: 'Moderación',
          contenido: (
            <p>
              La administración puede ocultar o eliminar contenido que incumpla estos términos y desactivar las cuentas que los
              incumplan de forma grave o reiterada. Todos los cambios quedan registrados.
            </p>
          ),
        },
        {
          id: 'disponibilidad',
          titulo: 'Disponibilidad y responsabilidad',
          contenido: (
            <p>
              Trabajamos para que la plataforma esté disponible y funcione bien, pero se ofrece tal como está, sin garantizar que
              funcione sin interrupciones ni errores. No somos responsables de las decisiones ni de los plazos de las entidades, ni del
              contenido que publiquen los usuarios.
            </p>
          ),
        },
        {
          id: 'cambios',
          titulo: 'Cambios en los términos',
          contenido: (
            <p>
              Podemos actualizar estos términos. Publicaremos la nueva versión en esta página con su fecha y, si los cambios son
              importantes, te avisaremos. Si sigues usando la plataforma después del cambio, aceptas la nueva versión.
            </p>
          ),
        },
        {
          id: 'ley',
          titulo: 'Ley aplicable y contacto',
          contenido: (
            <p>
              Estos términos se rigen por las leyes de la República de Colombia. Para preguntas sobre ellos escríbenos a <CorreoContacto />.
            </p>
          ),
        },
      ]}
    />
  )
}
