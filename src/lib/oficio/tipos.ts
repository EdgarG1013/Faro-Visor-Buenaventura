/** Contenido de un oficio de respuesta (lo que se edita en la hoja y va al PDF). */
export interface DatosOficio {
  lugarFecha: string
  radicado: string
  destinatario: { tratamiento: string; nombre: string; correo: string; direccion: string }
  asunto: string
  referencia: string
  saludo: string
  /** Cuerpo en HTML (editor de texto): párrafos, negrita, cursiva, subrayado, listas y enlaces. */
  cuerpoHtml: string
  despedida: string
  firma: FirmaOficio
  entidad: { nombre: string; logo: string | null }
  caso: number
}

export interface FirmaOficio {
  nombre: string
  cargo: string
  /** URL o data URL de la imagen de la firma. */
  imagen: string | null
}
