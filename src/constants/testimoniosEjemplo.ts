import type { Testimonio } from '@/api/contenidoService'

/**
 * Testimonios de EJEMPLO, tomados de la landing anterior.
 * Solo se muestran mientras no hay conexión con Supabase, y la sección lo
 * indica en pantalla. En producción se leen de la tabla `testimonios`.
 */
export const TESTIMONIOS_EJEMPLO: Testimonio[] = [
  {
    id: 'ejemplo-1',
    nombre_ciudadano: 'María González',
    cargo_ocupacion: 'Comerciante del Centro',
    contenido_testimonio:
      'Reporté un problema con el alumbrado público en mi cuadra y fue resuelto en menos de una semana. La comunicación fue clara y constante.',
    puntuacion: 5,
  },
  {
    id: 'ejemplo-2',
    nombre_ciudadano: 'Carlos Ramírez',
    cargo_ocupacion: 'Líder comunitario',
    contenido_testimonio:
      'Ahora podemos hacer seguimiento a cada reporte y ver qué respondió la entidad. Eso cambió la forma en que hablamos con las autoridades.',
    puntuacion: 5,
  },
  {
    id: 'ejemplo-3',
    nombre_ciudadano: 'Ana Lucía Torres',
    cargo_ocupacion: 'Residente de Buenaventura',
    contenido_testimonio: 'Me sorprendió la rapidez con la que respondieron a mi caso sobre una vía en mal estado.',
    puntuacion: 4,
  },
  {
    id: 'ejemplo-4',
    nombre_ciudadano: 'José Martínez',
    cargo_ocupacion: 'Docente',
    contenido_testimonio:
      'Las notificaciones por correo son muy prácticas: siempre sé en qué va mi reporte sin tener que entrar a revisar.',
    puntuacion: 5,
  },
  {
    id: 'ejemplo-5',
    nombre_ciudadano: 'Patricia Sánchez',
    cargo_ocupacion: 'Madre de familia',
    contenido_testimonio:
      'Reporté una alcantarilla tapada cerca del colegio de mis hijos. La atención fue profesional y se solucionó rápido.',
    puntuacion: 5,
  },
]
