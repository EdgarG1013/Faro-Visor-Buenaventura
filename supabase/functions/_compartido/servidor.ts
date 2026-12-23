// Faro Visor · Utilidades comunes de las Edge Functions (CORS, respuestas, SMTP).
import { createTransport } from 'npm:nodemailer@6.9.7'

const permitidos = (Deno.env.get('ORIGENES_PERMITIDOS') ?? '*').split(',').map((o) => o.trim()).filter(Boolean)

export function cabeceras(origen: string | null): Record<string, string> {
  const permitido = permitidos.includes('*') ? '*' : origen && permitidos.includes(origen) ? origen : (permitidos[0] ?? '')
  return {
    'Access-Control-Allow-Origin': permitido,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

export const responder = (estado: number, cuerpo: unknown, origen: string | null) =>
  new Response(JSON.stringify(cuerpo), { status: estado, headers: { ...cabeceras(origen), 'Content-Type': 'application/json' } })

/** URL de la plataforma (sin barra final) y del logo de los correos. */
export function baseCorreo() {
  const urlAplicacion = Deno.env.get('URL_APLICACION')?.replace(/\/$/, '') ?? null
  return { urlAplicacion, logo: urlAplicacion ? `${urlAplicacion}/correo/logo-faro-visor.png` : null }
}

export function transporte() {
  const puerto = parseInt(Deno.env.get('SMTP_PORT') ?? '587')
  return createTransport({
    host: Deno.env.get('SMTP_HOST'),
    port: puerto,
    // 465 usa TLS desde el inicio (Gmail); 587 negocia STARTTLS
    secure: puerto === 465,
    auth: { user: Deno.env.get('SMTP_USER'), pass: Deno.env.get('SMTP_PASS') },
  })
}

export const remitente = () => Deno.env.get('SMTP_FROM') ?? Deno.env.get('SMTP_USER')
