/**
 * Saneador mínimo para los mensajes con formato que escribían las entidades en
 * la plataforma anterior (editor de texto enriquecido). Solo conserva etiquetas
 * de formato básicas y enlaces http(s)/mailto; todo lo demás se reduce a su
 * texto. Nunca se insertan atributos de estilo ni de eventos.
 */
const PERMITIDAS = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'BR', 'P', 'DIV', 'UL', 'OL', 'LI', 'A'])

export const tieneHtml = (texto: string) => /<\/?[a-z][\s\S]*?>/i.test(texto)

export function sanearHtml(html: string): string {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html')
  const salida = document.createElement('div')

  const copiar = (origen: Node, destino: Node) => {
    origen.childNodes.forEach((nodo) => {
      if (nodo.nodeType === Node.TEXT_NODE) {
        destino.appendChild(document.createTextNode(nodo.textContent ?? ''))
        return
      }
      if (nodo.nodeType !== Node.ELEMENT_NODE) return
      const el = nodo as Element
      if (!PERMITIDAS.has(el.tagName)) {
        // Etiqueta no permitida: se conserva solo su contenido
        if (!['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT'].includes(el.tagName)) copiar(el, destino)
        return
      }
      const limpio = document.createElement(el.tagName.toLowerCase())
      if (el.tagName === 'A') {
        const href = el.getAttribute('href') ?? ''
        if (/^(https?:|mailto:)/i.test(href)) {
          limpio.setAttribute('href', href)
          limpio.setAttribute('target', '_blank')
          limpio.setAttribute('rel', 'noopener noreferrer nofollow')
        }
      }
      copiar(el, limpio)
      destino.appendChild(limpio)
    })
  }

  copiar(doc.body.firstChild ?? doc.body, salida)
  return salida.innerHTML
}

/** Solo el texto de un mensaje con formato (para resúmenes de una línea). */
export function textoDeHtml(texto: string): string {
  if (!tieneHtml(texto)) return texto
  return (new DOMParser().parseFromString(texto, 'text/html').body.textContent ?? '').replace(/\s+/g, ' ').trim()
}
