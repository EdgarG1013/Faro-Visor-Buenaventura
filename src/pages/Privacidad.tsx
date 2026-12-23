import { Link } from 'react-router'
import { CorreoContacto, PaginaLegal } from '@/components/legal/PaginaLegal'

/** Política de tratamiento de datos personales (Ley 1581 de 2012 y Decreto 1377 de 2013). */
export function Privacidad() {
  return (
    <PaginaLegal
      titulo="Política de privacidad"
      descripcion="Qué datos personales recogemos en Faro Visor, para qué los usamos, quién los ve y cómo puedes ejercer tus derechos."
      introduccion={
        <p>
          Esta es la política de tratamiento de datos personales de Faro Visor Buenaventura, conforme a la Ley 1581 de 2012, el
          Decreto 1377 de 2013 (incorporado en el Decreto 1074 de 2015) y demás normas colombianas de protección de datos. Al
          crear una cuenta y aceptarla, autorizas el tratamiento de tus datos en los términos que aquí se describen.
        </p>
      }
      secciones={[
        {
          id: 'responsable',
          titulo: 'Responsable del tratamiento',
          contenido: (
            <>
              <p>
                Faro Visor Buenaventura es una plataforma ciudadana desarrollada por Edgar Stiven García Aragón, Farid Sebastián
                España Rodríguez y Johnny Stanley Ortiz Mondragón, en Buenaventura, Valle del Cauca, Colombia. Somos los
                responsables del tratamiento de los datos que se recogen en la plataforma.
              </p>
              <p>Canal de atención para asuntos de datos personales: <CorreoContacto />.</p>
            </>
          ),
        },
        {
          id: 'datos',
          titulo: 'Datos que recogemos',
          contenido: (
            <ul>
              <li><strong>Cuenta:</strong> nombre, apellido, correo electrónico y, si los agregas, teléfono, dirección y foto de perfil. Si entras con Google, recibimos tu nombre, tu correo y tu foto de Google. Tu contraseña la gestiona nuestro proveedor de autenticación y nunca la vemos.</li>
              <li><strong>Reportes:</strong> título, descripción, categoría, ubicación en el mapa, dirección y las fotos, videos o documentos que adjuntes.</li>
              <li><strong>Participación:</strong> respuestas y solicitudes de reapertura, calificaciones, testimonios y las confirmaciones (validaciones) que hagas de reportes de otras personas, con sus fotos o videos.</li>
              <li><strong>Seguridad:</strong> fecha y hora de inicio y cierre de sesión, dirección IP, navegador y sistema del dispositivo, y el registro de los cambios que se hacen en la plataforma.</li>
              <li><strong>Avisos:</strong> las notificaciones y correos que te enviamos sobre tus reportes.</li>
            </ul>
          ),
        },
        {
          id: 'finalidades',
          titulo: 'Para qué los usamos',
          contenido: (
            <ul>
              <li>Crear y administrar tu cuenta y permitirte iniciar sesión.</li>
              <li>Recibir tus reportes, enviarlos a la entidad responsable y hacer su seguimiento hasta el cierre.</li>
              <li>Avisarte por la plataforma y por correo de cada cambio en tus casos.</li>
              <li>Permitir que la entidad asignada te contacte si necesita más información para atender el caso.</li>
              <li>Mostrar en el mapa los problemas reportados en la ciudad, sin revelar quién los reportó.</li>
              <li>Elaborar estadísticas agregadas sobre los reportes y la atención.</li>
              <li>Proteger la plataforma: detectar accesos indebidos, abusos y mantener la trazabilidad de los cambios.</li>
            </ul>
          ),
        },
        {
          id: 'quien-ve',
          titulo: 'Quién ve tu información',
          contenido: (
            <ul>
              <li><strong>Cualquier persona:</strong> en el mapa público se ven el título, la descripción, la categoría, el estado y la ubicación de los reportes, nunca el nombre ni los datos de quien los hizo.</li>
              <li><strong>Usuarios con sesión:</strong> además ven las fotos y videos de los reportes y las confirmaciones de otros vecinos, todas anónimas.</li>
              <li><strong>La entidad asignada:</strong> ve tu nombre, correo, teléfono y dirección, solo en los casos que tiene asignados, para poder atenderlos.</li>
              <li><strong>La administración de la plataforma:</strong> ve los datos necesarios para revisar, asignar y moderar los reportes y para la seguridad de la plataforma.</li>
              <li><strong>Testimonios:</strong> si calificas un caso con un comentario, puede publicarse en la página de inicio con tu nombre, solo después de que la administración lo revise.</li>
            </ul>
          ),
        },
        {
          id: 'terceros',
          titulo: 'Proveedores que nos ayudan',
          contenido: (
            <>
              <p>No vendemos ni alquilamos tus datos. Para funcionar usamos estos proveedores, que tratan los datos por cuenta nuestra:</p>
              <ul>
                <li><strong>Supabase:</strong> base de datos, almacenamiento de archivos e inicio de sesión.</li>
                <li><strong>Vercel:</strong> alojamiento de la aplicación web.</li>
                <li><strong>Google:</strong> inicio de sesión con Google (si lo eliges), envío de correos y tipografías de la página.</li>
                <li><strong>OpenStreetMap:</strong> los mapas de la ciudad.</li>
              </ul>
              <p>
                Algunos de estos servicios guardan los datos en servidores fuera de Colombia. Al aceptar esta política autorizas esa
                transferencia, que se hace con proveedores que ofrecen medidas de seguridad adecuadas.
              </p>
            </>
          ),
        },
        {
          id: 'derechos',
          titulo: 'Tus derechos',
          contenido: (
            <>
              <p>Como titular de los datos tienes derecho a:</p>
              <ul>
                <li>Conocer, actualizar y rectificar tus datos.</li>
                <li>Pedir prueba de la autorización que nos diste.</li>
                <li>Saber qué uso le hemos dado a tus datos.</li>
                <li>Revocar la autorización y pedir que se eliminen tus datos, cuando no exista un deber legal o contractual de conservarlos.</li>
                <li>Presentar quejas ante la Superintendencia de Industria y Comercio (SIC) si consideras que no se respetaron tus derechos.</li>
                <li>Acceder gratuitamente a tus datos.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'solicitudes',
          titulo: 'Cómo ejercerlos',
          contenido: (
            <>
              <p>
                Puedes actualizar tu nombre, teléfono, dirección y foto en cualquier momento desde <strong>Mi perfil</strong>, dentro
                de tu panel. Para cualquier otra solicitud (consultar qué datos tenemos, corregirlos, eliminar tu cuenta o revocar la
                autorización) escríbenos a <CorreoContacto /> desde el correo de tu cuenta, indicando qué necesitas.
              </p>
              <ul>
                <li><strong>Consultas:</strong> las respondemos en máximo 10 días hábiles.</li>
                <li><strong>Reclamos</strong> (corrección, actualización o supresión): los atendemos en máximo 15 días hábiles.</li>
              </ul>
              <p>Si necesitamos más tiempo te lo diremos antes de que venza el plazo, con el motivo y la nueva fecha, como establece la ley.</p>
            </>
          ),
        },
        {
          id: 'conservacion',
          titulo: 'Cuánto tiempo los guardamos',
          contenido: (
            <p>
              Conservamos tus datos mientras tengas una cuenta activa y durante el tiempo necesario para el seguimiento de los casos
              y la trazabilidad de la atención. Si eliminas tu cuenta, los reportes que hiciste pueden conservarse para la
              estadística y la gestión de la ciudad, pero sin datos que te identifiquen.
            </p>
          ),
        },
        {
          id: 'seguridad',
          titulo: 'Cómo los protegemos',
          contenido: (
            <p>
              La información viaja cifrada (HTTPS). Cada persona solo puede consultar lo que su rol le permite (ciudadano, entidad o
              administración), con reglas que aplica la base de datos y no solo la aplicación. Registramos los accesos y los cambios
              para detectar usos indebidos. Ningún sistema es infalible: si detectamos un incidente que afecte tus datos, te lo
              informaremos.
            </p>
          ),
        },
        {
          id: 'menores',
          titulo: 'Menores de edad',
          contenido: (
            <p>
              Faro Visor está dirigido a personas mayores de edad. Los menores solo deben usarlo con la autorización y el
              acompañamiento de su representante legal, quien podrá ejercer los derechos descritos en esta política.
            </p>
          ),
        },
        {
          id: 'cambios',
          titulo: 'Cambios en esta política',
          contenido: (
            <p>
              Si cambiamos esta política, publicaremos la nueva versión en esta página con su fecha. Si los cambios son importantes,
              te avisaremos por la plataforma o por correo. Consulta también los <Link to="/terminos" className="font-semibold text-pacifico-700 underline">términos de servicio</Link> y la <Link to="/cookies" className="font-semibold text-pacifico-700 underline">política de cookies</Link>.
            </p>
          ),
        },
      ]}
    />
  )
}
