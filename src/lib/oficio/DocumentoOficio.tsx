import { Document, Font, Image, Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import type { ReactNode } from 'react'
import textoRegular from '@fontsource/red-hat-text/files/red-hat-text-latin-400-normal.woff?url'
import textoNegrita from '@fontsource/red-hat-text/files/red-hat-text-latin-700-normal.woff?url'
import textoCursiva from '@fontsource/red-hat-text/files/red-hat-text-latin-400-italic.woff?url'
import textoNegritaCursiva from '@fontsource/red-hat-text/files/red-hat-text-latin-700-italic.woff?url'
import tituloNegrita from '@fontsource/red-hat-display/files/red-hat-display-latin-700-normal.woff?url'
import { numeroCaso } from '@/lib/formato'
import type { DatosOficio } from './tipos'

Font.register({
  family: 'Red Hat Text',
  fonts: [
    { src: textoRegular, fontWeight: 400 },
    { src: textoNegrita, fontWeight: 700 },
    { src: textoCursiva, fontWeight: 400, fontStyle: 'italic' },
    { src: textoNegritaCursiva, fontWeight: 700, fontStyle: 'italic' },
  ],
})
Font.register({ family: 'Red Hat Display', fonts: [{ src: tituloNegrita, fontWeight: 700 }] })
// Sin guiones de separación silábica (el español del cuerpo se corta mal)
Font.registerHyphenationCallback((palabra) => [palabra])

const MAREA = '#013A6F'
const TEXTO = '#1F2A37'
const SUAVE = '#5B6B7C'

const e = StyleSheet.create({
  pagina: { paddingTop: 44, paddingBottom: 72, paddingHorizontal: 64, fontFamily: 'Red Hat Text', fontSize: 10.5, lineHeight: 1.5, color: TEXTO },
  encabezado: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logoFaro: { height: 40, width: 86, objectFit: 'contain' },
  entidad: { flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: 260 },
  entidadNombre: { fontFamily: 'Red Hat Display', fontWeight: 700, fontSize: 11, color: MAREA, textAlign: 'right' },
  logoEntidad: { height: 40, width: 40, objectFit: 'cover', borderRadius: 20 },
  linea: { marginTop: 12, marginBottom: 22, height: 2, backgroundColor: MAREA },
  lugarFecha: { textAlign: 'right' },
  radicado: { textAlign: 'right', fontSize: 9, color: SUAVE },
  destinatario: { marginTop: 22 },
  negrita: { fontWeight: 700 },
  bloque: { marginTop: 16 },
  parrafo: { marginBottom: 8, textAlign: 'justify' },
  item: { flexDirection: 'row', marginBottom: 4 },
  vineta: { width: 16 },
  firma: { marginTop: 34 },
  imagenFirma: { height: 56, width: 180, objectFit: 'contain', objectPosition: 'left' },
  lineaFirma: { width: 200, height: 1, backgroundColor: TEXTO, marginTop: 4, marginBottom: 4 },
  pie: { position: 'absolute', left: 64, right: 64, bottom: 32, flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#D5DEE7', paddingTop: 8, fontSize: 8, color: SUAVE },
})

/* ---------- cuerpo: HTML del editor → componentes del PDF ---------- */

interface Formato {
  negrita?: boolean
  cursiva?: boolean
  subrayado?: boolean
}

function enLinea(nodo: Node, f: Formato, clave: string): ReactNode {
  if (nodo.nodeType === Node.TEXT_NODE) {
    const texto = nodo.textContent ?? ''
    if (!f.negrita && !f.cursiva && !f.subrayado) return texto
    return (
      <Text key={clave} style={{ fontWeight: f.negrita ? 700 : 400, fontStyle: f.cursiva ? 'italic' : 'normal', textDecoration: f.subrayado ? 'underline' : 'none' }}>
        {texto}
      </Text>
    )
  }
  if (nodo.nodeType !== Node.ELEMENT_NODE) return null
  const el = nodo as Element
  const etiqueta = el.tagName
  if (etiqueta === 'BR') return '\n'
  const hijo = (formato: Formato) => [...el.childNodes].map((h, i) => enLinea(h, formato, `${clave}-${i}`))
  if (etiqueta === 'STRONG' || etiqueta === 'B') return hijo({ ...f, negrita: true })
  if (etiqueta === 'EM' || etiqueta === 'I') return hijo({ ...f, cursiva: true })
  if (etiqueta === 'U') return hijo({ ...f, subrayado: true })
  if (etiqueta === 'A') {
    const href = el.getAttribute('href') ?? ''
    return /^(https?:|mailto:)/i.test(href) ? (
      <Link key={clave} src={href} style={{ color: MAREA }}>
        {hijo(f)}
      </Link>
    ) : (
      hijo(f)
    )
  }
  return hijo(f)
}

function bloques(padre: Node, clave = 'b'): ReactNode[] {
  return [...padre.childNodes].map((nodo, i) => {
    const k = `${clave}-${i}`
    if (nodo.nodeType === Node.TEXT_NODE) {
      return nodo.textContent?.trim() ? <Text key={k} style={e.parrafo}>{nodo.textContent}</Text> : null
    }
    if (nodo.nodeType !== Node.ELEMENT_NODE) return null
    const el = nodo as Element
    if (el.tagName === 'UL' || el.tagName === 'OL') {
      const ordenada = el.tagName === 'OL'
      return (
        <View key={k} style={{ marginBottom: 8 }}>
          {[...el.children].map((li, n) => (
            <View key={`${k}-${n}`} style={e.item} wrap={false}>
              <Text style={e.vineta}>{ordenada ? `${n + 1}.` : '•'}</Text>
              <View style={{ flex: 1 }}>{[...li.childNodes].some((h) => h.nodeType === Node.ELEMENT_NODE && ['P', 'UL', 'OL'].includes((h as Element).tagName)) ? bloques(li, `${k}-${n}`) : <Text>{enLinea(li, {}, `${k}-${n}`)}</Text>}</View>
            </View>
          ))}
        </View>
      )
    }
    // Párrafo vacío = espacio entre párrafos (como en el editor)
    if (el.tagName === 'P' && !el.textContent?.trim()) return <Text key={k} style={{ height: 8 }}> </Text>
    return (
      <Text key={k} style={e.parrafo}>
        {enLinea(el, {}, k)}
      </Text>
    )
  })
}

function Cuerpo({ html }: { html: string }) {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return <View style={e.bloque}>{bloques(doc.body)}</View>
}

/* ---------- documento ---------- */

/**
 * Oficio institucional en A4: membrete con el logo de Faro Visor y el de la
 * entidad, datos del destinatario llenados desde el caso, cuerpo con
 * formato, firma del responsable y pie con el número de caso y la página.
 * Las imágenes deben llegar como PNG/JPG (ver imagenComoPng).
 */
export function DocumentoOficio({ datos, logoFaro }: { datos: DatosOficio; logoFaro: string | null }) {
  const d = datos
  return (
    <Document title={d.asunto} author={d.entidad.nombre} subject={d.asunto} creator="Faro Visor Buenaventura" producer="Faro Visor Buenaventura" language="es">
      <Page size="A4" style={e.pagina}>
        <View style={e.encabezado}>
          {logoFaro ? <Image src={logoFaro} style={e.logoFaro} /> : <Text style={e.entidadNombre}>Faro Visor</Text>}
          <View style={e.entidad}>
            <Text style={e.entidadNombre}>{d.entidad.nombre}</Text>
            {d.entidad.logo ? (
              <Image src={d.entidad.logo} style={e.logoEntidad} />
            ) : (
              // Sin foto de perfil: la inicial, como en la hoja
              <View style={[e.logoEntidad, { backgroundColor: '#03788A', justifyContent: 'center', alignItems: 'center' }]}>
                <Text style={{ color: '#FFFFFF', fontWeight: 700, fontSize: 16 }}>{d.entidad.nombre.charAt(0).toUpperCase()}</Text>
              </View>
            )}
          </View>
        </View>
        <View style={e.linea} />

        <Text style={e.lugarFecha}>{d.lugarFecha}</Text>
        {d.radicado.trim() && <Text style={e.radicado}>Radicado: {d.radicado}</Text>}

        <View style={e.destinatario}>
          {d.destinatario.tratamiento.trim() && <Text>{d.destinatario.tratamiento}</Text>}
          <Text style={e.negrita}>{d.destinatario.nombre}</Text>
          {d.destinatario.correo.trim() && <Text>{d.destinatario.correo}</Text>}
          {d.destinatario.direccion.trim() && <Text>{d.destinatario.direccion}</Text>}
        </View>

        <Text style={e.bloque}>
          <Text style={e.negrita}>Asunto: </Text>
          {d.asunto}
        </Text>
        {d.referencia.trim() && (
          <Text style={{ marginTop: 4 }}>
            <Text style={e.negrita}>Referencia: </Text>
            {d.referencia}
          </Text>
        )}

        {d.saludo.trim() && <Text style={e.bloque}>{d.saludo}</Text>}
        <Cuerpo html={d.cuerpoHtml} />
        {d.despedida.trim() && <Text style={{ marginTop: 8 }}>{d.despedida}</Text>}

        <View style={e.firma} wrap={false}>
          {d.firma.imagen ? <Image src={d.firma.imagen} style={e.imagenFirma} /> : <View style={{ height: 40 }} />}
          <View style={e.lineaFirma} />
          {d.firma.nombre.trim() && <Text style={e.negrita}>{d.firma.nombre}</Text>}
          {d.firma.cargo.trim() && <Text>{d.firma.cargo}</Text>}
          <Text>{d.entidad.nombre}</Text>
        </View>

        <View style={e.pie} fixed>
          <Text>Faro Visor Buenaventura · {numeroCaso(d.caso)}</Text>
          <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}
