import { Link } from 'react-router'
import { PaginaLegal } from '@/components/legal/PaginaLegal'

const enlace = 'font-semibold text-pacifico-700 underline'

/** Política de cookies y almacenamiento local. */
export function Cookies() {
  return (
    <PaginaLegal
      titulo="Política de cookies"
      descripcion="Faro Visor no usa cookies de publicidad ni de analítica. Aquí explicamos qué guarda tu navegador cuando usas la plataforma y por qué."
      introduccion={
        <p>
          Las cookies y el almacenamiento local son pequeños datos que una página guarda en tu navegador. Faro Visor solo guarda lo
          necesario para que la plataforma funcione y para recordar algunas preferencias. No te rastreamos entre sitios ni
          vendemos esta información.
        </p>
      }
      secciones={[
        {
          id: 'necesarios',
          titulo: 'Necesarios para funcionar',
          contenido: (
            <ul>
              <li><strong>Sesión:</strong> cuando inicias sesión, el navegador guarda tu sesión para que no tengas que entrar en cada página. Se borra al cerrar sesión.</li>
              <li><strong>Bienvenida:</strong> un indicador temporal (dura mientras la pestaña esté abierta) para mostrar la animación de bienvenida solo al iniciar sesión.</li>
            </ul>
          ),
        },
        {
          id: 'preferencias',
          titulo: 'Preferencias y borradores',
          contenido: (
            <ul>
              <li>Si el menú lateral del panel está contraído o abierto.</li>
              <li>El formato que elegiste para cada gráfica de estadísticas (barras, torta, línea…).</li>
              <li>Los borradores de respuestas que una entidad deja sin enviar, para no perderlos.</li>
            </ul>
          ),
        },
        {
          id: 'terceros',
          titulo: 'Servicios de terceros',
          contenido: (
            <>
              <p>Algunas partes de la página se cargan desde otros servicios, que reciben tu dirección IP como cualquier sitio web que visitas:</p>
              <ul>
                <li><strong>Google Fonts:</strong> las tipografías de la página.</li>
                <li><strong>OpenStreetMap:</strong> las imágenes de los mapas.</li>
                <li><strong>Google:</strong> si eliges entrar con tu cuenta de Google, Google usa sus propias cookies en su página de inicio de sesión.</li>
              </ul>
              <p>Cada servicio tiene su propia política de privacidad.</p>
            </>
          ),
        },
        {
          id: 'control',
          titulo: 'Cómo controlarlas',
          contenido: (
            <p>
              Puedes borrar las cookies y los datos de sitios desde la configuración de tu navegador. Si lo haces, se cerrará tu
              sesión y se perderán tus preferencias y borradores. Bloquear el almacenamiento del sitio impide iniciar sesión, pero
              puedes seguir viendo la página de inicio y el mapa público.
            </p>
          ),
        },
        {
          id: 'mas',
          titulo: 'Más información',
          contenido: (
            <p>
              Para saber cómo tratamos tus datos personales consulta la <Link to="/privacidad" className={enlace}>política de privacidad</Link> y los <Link to="/terminos" className={enlace}>términos de servicio</Link>.
            </p>
          ),
        },
      ]}
    />
  )
}
