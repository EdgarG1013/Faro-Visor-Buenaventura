// =====================================================================
// Faro Visor · Diseño de los correos
//
// Una sola base para todos los correos: los de las Edge Functions
// (send-email, enviar-oficio) y las plantillas de Supabase Auth que genera
// supabase/correos/generar.ts. HTML de tablas con estilos en línea, que es lo
// que respetan Gmail, Outlook y Apple Mail. Solo TypeScript borrable (sin
// dependencias) para poder usarlo en Deno y en Node.
// =====================================================================

export const COLOR = {
  hondo: '#061B33',
  marea: '#013A6F',
  pacifico: '#03788A',
  haz: '#FEBC37',
  hazSuave: '#FFF6E0',
  niebla: '#EEF4F8',
  linea: '#D5DEE7',
  texto: '#1F2A37',
  suave: '#5B6B7C',
}

const FUENTE = "'Red Hat Text', 'Segoe UI', Helvetica, Arial, sans-serif"
const FUENTE_TITULO = "'Red Hat Display', 'Red Hat Text', 'Segoe UI', Helvetica, Arial, sans-serif"

export function escapar(texto: string | null | undefined): string {
  return String(texto ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string)
}

/** Párrafos de texto plano (los saltos de línea se respetan). */
export function parrafos(texto: string): string {
  return escapar(texto)
    .split(/\n{2,}/)
    .filter((p) => p.trim())
    .map((p) => `<p style="margin:0 0 12px">${p.replace(/\n/g, '<br>')}</p>`)
    .join('')
}

/** Texto plano a partir del HTML del editor (para no reenviar HTML ajeno en el correo). */
export function textoPlano(html: string): string {
  return String(html ?? '')
    .replace(/<\/(p|li|div|h[1-6])>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function parrafo(html: string): string {
  return `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:${COLOR.texto}">${html}</p>`
}

/** Botón que funciona en todos los clientes (también Outlook de escritorio). */
export function boton(texto: string, url: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px">
  <tr><td align="center" bgcolor="${COLOR.marea}" style="border-radius:999px">
    <a href="${url}" target="_blank" style="display:inline-block;padding:14px 32px;font-family:${FUENTE};font-size:16px;font-weight:700;line-height:1.2;color:#ffffff;text-decoration:none;border-radius:999px">${escapar(texto)}</a>
  </td></tr>
</table>`
}

/** Enlace de respaldo por si el botón no se puede tocar. */
export function enlaceAlterno(url: string, textoUrl: string = url): string {
  return `<p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:${COLOR.suave}">Si el botón no funciona, copia este enlace en tu navegador:</p>
<p style="margin:0 0 24px;padding:12px 14px;background:${COLOR.niebla};border-radius:8px;font-size:13px;line-height:1.5;word-break:break-all"><a href="${url}" style="color:${COLOR.marea}">${textoUrl}</a></p>`
}

/** Recuadro de aviso (vencimiento, seguridad). */
export function nota(html: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px">
  <tr><td style="background:${COLOR.hazSuave};border-left:4px solid ${COLOR.haz};border-radius:8px;padding:14px 16px;font-size:14px;line-height:1.55;color:#5A4300">${html}</td></tr>
</table>`
}

/** Cita (mensaje de la entidad, nota de la administración). */
export function cita(html: string, autor?: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 24px">
  <tr><td style="border-left:3px solid ${COLOR.pacifico};padding:4px 0 4px 16px;font-size:15px;line-height:1.6;color:#334155">${html}${autor ? `<p style="margin:8px 0 0;font-size:13px;color:${COLOR.suave}">${escapar(autor)}</p>` : ''}</td></tr>
</table>`
}

/** Ficha con pares etiqueta / valor (resumen de un reporte). */
export function ficha(filas: [string, string][]): string {
  const celdas = filas
    .filter(([, valor]) => valor)
    .map(
      ([etiqueta, valor], i) => `<tr>
    <td style="padding:${i ? '10px' : '0'} 0 0;font-size:13px;color:${COLOR.suave};width:120px;vertical-align:top">${escapar(etiqueta)}</td>
    <td style="padding:${i ? '10px' : '0'} 0 0;font-size:15px;color:${COLOR.texto};font-weight:600;vertical-align:top">${valor}</td>
  </tr>`,
    )
    .join('')
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px">
  <tr><td style="background:${COLOR.niebla};border-radius:12px;padding:18px 20px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${celdas}</table>
  </td></tr>
</table>`
}

/** Insignia de estado (texto, nunca solo color). */
export function insignia(texto: string, fondo = COLOR.niebla, color = COLOR.marea): string {
  return `<span style="display:inline-block;padding:4px 12px;border-radius:999px;background:${fondo};color:${color};font-size:14px;font-weight:700">${escapar(texto)}</span>`
}

export interface OpcionesCorreo {
  /** Título de la pestaña o vista previa del cliente de correo. */
  asunto: string
  /** Texto que algunos clientes muestran junto al asunto. */
  preencabezado: string
  /** Rótulo pequeño sobre el título ("Reporte recibido"). */
  etiqueta: string
  titulo: string
  /** HTML del cuerpo (usar parrafo, boton, nota, cita, ficha…). */
  cuerpo: string
  /** URL pública del logo (PNG). Sin ella, el nombre en texto. */
  logo: string | null
  /** Dirección de la plataforma para el pie. */
  urlAplicacion: string | null
  /** Por qué le llega este correo. */
  motivo: string
}

/**
 * Correo completo: encabezado azul noche con el logo, línea amarilla de los
 * haces, contenido blanco y pie. Ancho de 600 px que se adapta al celular.
 */
export function plantillaCorreo(o: OpcionesCorreo): string {
  const anio = new Date().getFullYear()
  const marca = o.logo
    ? `<img src="${o.logo}" width="171" height="80" alt="Faro Visor Buenaventura" style="display:block;border:0;outline:none;width:171px;height:80px">`
    : `<span style="font-family:${FUENTE_TITULO};font-size:24px;font-weight:800;color:#ffffff">Faro Visor <span style="color:${COLOR.haz}">Buenaventura</span></span>`
  const sitio = o.urlAplicacion ? `<a href="${o.urlAplicacion}" style="color:${COLOR.marea};font-weight:700;text-decoration:none">${escapar(o.urlAplicacion.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a>` : 'Faro Visor Buenaventura'
  return `<!DOCTYPE html>
<html lang="es" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapar(o.asunto)}</title>
<link href="https://fonts.googleapis.com/css2?family=Red+Hat+Display:wght@700;800&family=Red+Hat+Text:wght@400;600;700&display=swap" rel="stylesheet">
<style>
  body { margin:0; padding:0; -webkit-text-size-adjust:100%; }
  a { color:${COLOR.marea}; }
  @media (max-width: 620px) {
    .contenedor { width:100% !important; }
    .relleno { padding-left:24px !important; padding-right:24px !important; }
    .titulo { font-size:24px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:${COLOR.niebla}">
<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all">${escapar(o.preencabezado)}&nbsp;&#847;&nbsp;&#847;&nbsp;&#847;&nbsp;&#847;&nbsp;&#847;&nbsp;&#847;&nbsp;&#847;&nbsp;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLOR.niebla}" style="background:${COLOR.niebla}">
  <tr><td align="center" style="padding:32px 12px">
    <table role="presentation" class="contenedor" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;font-family:${FUENTE}">
      <tr><td class="relleno" bgcolor="${COLOR.hondo}" style="background:${COLOR.hondo};border-radius:16px 16px 0 0;padding:28px 40px">${marca}</td></tr>
      <tr><td bgcolor="${COLOR.haz}" style="background:${COLOR.haz};height:4px;font-size:0;line-height:0">&nbsp;</td></tr>
      <tr><td class="relleno" bgcolor="#ffffff" style="background:#ffffff;padding:36px 40px 28px">
        <p style="margin:0 0 8px;font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:${COLOR.pacifico}">${escapar(o.etiqueta)}</p>
        <h1 class="titulo" style="margin:0 0 20px;font-family:${FUENTE_TITULO};font-size:28px;line-height:1.2;font-weight:800;color:${COLOR.marea}">${escapar(o.titulo)}</h1>
        ${o.cuerpo}
      </td></tr>
      <tr><td class="relleno" bgcolor="#ffffff" style="background:#ffffff;border-top:1px solid ${COLOR.linea};border-radius:0 0 16px 16px;padding:22px 40px 26px">
        <p style="margin:0 0 6px;font-size:14px;line-height:1.5;color:${COLOR.texto}"><strong style="font-family:${FUENTE_TITULO}">Faro Visor Buenaventura</strong> · Que tu barrio se vea.</p>
        <p style="margin:0 0 10px;font-size:13px;line-height:1.5;color:${COLOR.suave}">${escapar(o.motivo)}</p>
        <p style="margin:0;font-size:12px;line-height:1.5;color:${COLOR.suave}">${sitio} · © ${anio} Faro Visor Buenaventura</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`
}
