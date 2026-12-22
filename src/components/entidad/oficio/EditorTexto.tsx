import { useState } from 'react'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { Bold, Check, Italic, Link2, List, ListOrdered, Redo2, Underline, Undo2, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface EditorTextoProps {
  /** HTML inicial (para reemplazarlo, cambia la `key` del componente). */
  valorInicial: string
  alCambiar: (html: string) => void
  etiqueta: string
  marcador?: string
  /** `hoja`: sin borde, dentro del oficio. `caja`: campo con borde, para un mensaje. */
  variante?: 'hoja' | 'caja'
  invalido?: boolean
  idDescripcion?: string
}

const contenido =
  '[&_.ProseMirror]:outline-none [&_.ProseMirror_p]:my-2 [&_.ProseMirror_ul]:my-2 [&_.ProseMirror_ul]:list-disc [&_.ProseMirror_ul]:pl-6 [&_.ProseMirror_ol]:my-2 [&_.ProseMirror_ol]:list-decimal [&_.ProseMirror_ol]:pl-6 [&_.ProseMirror_li_p]:my-0.5 [&_.ProseMirror_a]:text-pacifico-700 [&_.ProseMirror_a]:underline'

/**
 * Editor de texto con formato básico (como el de la plataforma anterior):
 * negrita, cursiva, subrayado, listas y enlaces. Produce HTML que la app
 * muestra saneado y que el oficio convierte a PDF.
 */
export function EditorTexto({ valorInicial, alCambiar, etiqueta, marcador, variante = 'caja', invalido, idDescripcion }: EditorTextoProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false,
        codeBlock: false,
        code: false,
        blockquote: false,
        horizontalRule: false,
        strike: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: 'https', protocols: ['http', 'https', 'mailto'] },
      }),
      Placeholder.configure({ placeholder: marcador ?? '' }),
    ],
    content: valorInicial,
    onUpdate: ({ editor: e }) => alCambiar(e.getHTML()),
    editorProps: {
      attributes: {
        'aria-label': etiqueta,
        'aria-multiline': 'true',
        role: 'textbox',
        ...(invalido ? { 'aria-invalid': 'true' } : {}),
        ...(idDescripcion ? { 'aria-describedby': idDescripcion } : {}),
        class: cn('min-h-40 leading-relaxed', variante === 'caja' ? 'px-4 py-3' : 'py-1'),
      },
    },
  })

  const estado = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      negrita: e?.isActive('bold') ?? false,
      cursiva: e?.isActive('italic') ?? false,
      subrayado: e?.isActive('underline') ?? false,
      vinetas: e?.isActive('bulletList') ?? false,
      numerada: e?.isActive('orderedList') ?? false,
      enlace: e?.isActive('link') ?? false,
      deshacer: e?.can().undo() ?? false,
      rehacer: e?.can().redo() ?? false,
    }),
  })
  const [enlace, setEnlace] = useState<string | null>(null)

  if (!editor) return null
  const cadena = () => editor.chain().focus()

  const aplicarEnlace = () => {
    const url = (enlace ?? '').trim()
    if (!url) cadena().extendMarkRange('link').unsetLink().run()
    else cadena().extendMarkRange('link').setLink({ href: /^(https?:|mailto:)/i.test(url) ? url : `https://${url}` }).run()
    setEnlace(null)
  }

  const botones = [
    { id: 'negrita', etiqueta: 'Negrita (Ctrl+B)', icono: Bold, activo: estado?.negrita, accion: () => cadena().toggleBold().run() },
    { id: 'cursiva', etiqueta: 'Cursiva (Ctrl+I)', icono: Italic, activo: estado?.cursiva, accion: () => cadena().toggleItalic().run() },
    { id: 'subrayado', etiqueta: 'Subrayado (Ctrl+U)', icono: Underline, activo: estado?.subrayado, accion: () => cadena().toggleUnderline().run() },
    { id: 'vinetas', etiqueta: 'Lista con viñetas', icono: List, activo: estado?.vinetas, accion: () => cadena().toggleBulletList().run() },
    { id: 'numerada', etiqueta: 'Lista numerada', icono: ListOrdered, activo: estado?.numerada, accion: () => cadena().toggleOrderedList().run() },
    { id: 'enlace', etiqueta: 'Enlace', icono: Link2, activo: estado?.enlace, accion: () => setEnlace(editor.getAttributes('link').href ?? '') },
  ]

  return (
    <div className={cn(variante === 'caja' ? cn('overflow-hidden rounded-xl border bg-white focus-within:border-marea', invalido ? 'border-senal-700' : 'border-linea') : '')}>
      <div
        role="toolbar"
        aria-label={`Formato de ${etiqueta.toLowerCase()}`}
        className={cn('flex flex-wrap items-center gap-0.5 print:hidden', variante === 'caja' ? 'border-b border-linea bg-niebla/50 p-1.5' : 'sticky top-14 z-10 -mx-2 mb-2 rounded-lg border border-linea bg-white/95 p-1 backdrop-blur md:top-2')}
      >
        {botones.map((b, i) => (
          <span key={b.id} className="contents">
            {(i === 3 || i === 5) && <span className="mx-1 h-5 w-px bg-linea" aria-hidden />}
            <button
              type="button"
              onClick={b.accion}
              aria-pressed={!!b.activo}
              title={b.etiqueta}
              className={cn('grid size-9 place-items-center rounded-md transition-colors', b.activo ? 'bg-marea text-white' : 'text-pizarra hover:bg-niebla hover:text-marea')}
            >
              <b.icono className="size-4" aria-hidden />
              <span className="sr-only">{b.etiqueta}</span>
            </button>
          </span>
        ))}
        <span className="ml-auto flex">
          <button type="button" onClick={() => cadena().undo().run()} disabled={!estado?.deshacer} title="Deshacer (Ctrl+Z)" className="grid size-9 place-items-center rounded-md text-pizarra hover:bg-niebla disabled:opacity-40">
            <Undo2 className="size-4" aria-hidden />
            <span className="sr-only">Deshacer</span>
          </button>
          <button type="button" onClick={() => cadena().redo().run()} disabled={!estado?.rehacer} title="Rehacer (Ctrl+Y)" className="grid size-9 place-items-center rounded-md text-pizarra hover:bg-niebla disabled:opacity-40">
            <Redo2 className="size-4" aria-hidden />
            <span className="sr-only">Rehacer</span>
          </button>
        </span>
        {enlace !== null && (
          <div className="flex w-full items-center gap-1.5 p-1">
            <label className="sr-only" htmlFor="campo-enlace">Dirección del enlace</label>
            <input
              id="campo-enlace"
              autoFocus
              value={enlace}
              onChange={(e) => setEnlace(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  aplicarEnlace()
                }
                if (e.key === 'Escape') setEnlace(null)
              }}
              placeholder="https://… (vacío para quitar el enlace)"
              className="h-9 min-w-0 flex-1 rounded-md border border-linea px-3 text-sm focus-visible:border-marea"
            />
            <button type="button" onClick={aplicarEnlace} title="Aplicar enlace" className="grid size-9 place-items-center rounded-md bg-marea text-white">
              <Check className="size-4" aria-hidden />
              <span className="sr-only">Aplicar enlace</span>
            </button>
            <button type="button" onClick={() => setEnlace(null)} title="Cancelar" className="grid size-9 place-items-center rounded-md text-pizarra hover:bg-niebla">
              <X className="size-4" aria-hidden />
              <span className="sr-only">Cancelar</span>
            </button>
          </div>
        )}
      </div>
      <EditorContent editor={editor} className={contenido} />
    </div>
  )
}
