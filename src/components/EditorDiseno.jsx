import { useEffect } from 'react'
import { useEditor, useEditorState, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Placeholder, CharacterCount } from '@tiptap/extensions'

// Editor de texto enriquecido (TipTap) para describir el diseño de un encargo.
// Entrega HTML simple: negrita, cursiva, subrayado, tachado y listas.
export default function EditorDiseno({ id, value, onChange, maxCaracteres = 1000, placeholder, invalido = false }) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false,
        code: false,
        codeBlock: false,
        blockquote: false,
        horizontalRule: false,
        link: false
      }),
      Placeholder.configure({ placeholder }),
      CharacterCount.configure({ limit: maxCaracteres })
    ],
    content: value || '',
    editorProps: {
      attributes: {
        id,
        class: 'editor-diseno-area',
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': placeholder || 'Descripción del diseño'
      }
    },
    onUpdate: ({ editor: ed }) => {
      const texto = ed.getText().trim()
      onChange(texto ? ed.getHTML() : '', texto)
    }
  })

  // Si el formulario se reinicia desde afuera, el editor también se vacía
  useEffect(() => {
    if (editor && !value && !editor.isEmpty) editor.commands.clearContent()
  }, [editor, value])

  const estado = useEditorState({
    editor,
    selector: ({ editor: ed }) =>
      ed
        ? {
            bold: ed.isActive('bold'),
            italic: ed.isActive('italic'),
            underline: ed.isActive('underline'),
            strike: ed.isActive('strike'),
            bulletList: ed.isActive('bulletList'),
            orderedList: ed.isActive('orderedList'),
            puedeDeshacer: ed.can().undo(),
            puedeRehacer: ed.can().redo(),
            caracteres: ed.storage.characterCount.characters()
          }
        : null
  })

  if (!editor || !estado) return null

  const boton = (nombre, etiqueta, contenido, accion, activo, deshabilitado = false) => (
    <button
      type="button"
      key={nombre}
      className={`editor-boton ${activo ? 'activo' : ''}`}
      title={etiqueta}
      aria-label={etiqueta}
      aria-pressed={activo}
      disabled={deshabilitado}
      onMouseDown={(e) => e.preventDefault()} // no quitar el foco del texto
      onClick={accion}
    >
      {contenido}
    </button>
  )

  const cadena = () => editor.chain().focus()

  return (
    <div className={`editor-diseno ${invalido ? 'invalido' : ''}`}>
      <div className="editor-barra" role="toolbar" aria-label="Formato del texto">
        {boton('b', 'Negrita', <strong>B</strong>, () => cadena().toggleBold().run(), estado.bold)}
        {boton('i', 'Cursiva', <em>I</em>, () => cadena().toggleItalic().run(), estado.italic)}
        {boton('u', 'Subrayado', <u>U</u>, () => cadena().toggleUnderline().run(), estado.underline)}
        {boton('s', 'Tachado', <s>S</s>, () => cadena().toggleStrike().run(), estado.strike)}
        <span className="editor-separador" />
        {boton('ul', 'Lista con viñetas', '• Lista', () => cadena().toggleBulletList().run(), estado.bulletList)}
        {boton('ol', 'Lista numerada', '1. Lista', () => cadena().toggleOrderedList().run(), estado.orderedList)}
        <span className="editor-separador" />
        {boton('undo', 'Deshacer', '↶', () => cadena().undo().run(), false, !estado.puedeDeshacer)}
        {boton('redo', 'Rehacer', '↷', () => cadena().redo().run(), false, !estado.puedeRehacer)}
      </div>
      <EditorContent editor={editor} />
      <div className="editor-contador">
        {estado.caracteres}/{maxCaracteres}
      </div>
    </div>
  )
}
