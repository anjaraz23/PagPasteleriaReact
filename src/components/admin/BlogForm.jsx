import { useState } from 'react'
import { Modal } from 'react-bootstrap'
import { fotoADataUrl, imagenValida } from './comunes.js'

const hoy = () => new Date().toLocaleDateString('sv-SE') // yyyy-mm-dd en hora local

// El contenido se escribe en un solo cuadro; cada línea en blanco separa un párrafo
const separarParrafos = (texto) =>
  texto
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
    .filter(Boolean)

const contarPalabras = (texto) => (texto.trim() ? texto.trim().split(/\s+/).length : 0)

// Se calcula con ~200 palabras por minuto, como la mayoría de los blogs
const minutosLectura = (texto) => Math.max(1, Math.round(contarPalabras(texto) / 200))

const vacio = () => ({
  titulo: '',
  categoria: '',
  autor: 'Equipo Creamy',
  fecha: hoy(),
  minutos: '1',
  imagen: '',
  alt: '',
  resumen: '',
  contenido: ''
})

const desdeBlog = (b) => ({
  titulo: b.titulo || '',
  categoria: b.categoria || '',
  autor: b.autor || '',
  fecha: b.fecha || hoy(),
  minutos: String(b.minutos ?? 1),
  imagen: b.imagen || '',
  alt: b.alt || '',
  resumen: b.resumen || '',
  contenido: (Array.isArray(b.contenido) ? b.contenido : [b.contenido || '']).join('\n\n')
})

function validar(f, blogs, editando) {
  const e = {}
  const titulo = f.titulo.trim()
  if (titulo.length < 5 || titulo.length > 200) e.titulo = 'El título debe tener entre 5 y 200 caracteres.'
  else if (blogs.some((b) => b.id !== editando?.id && b.titulo.toLowerCase() === titulo.toLowerCase())) {
    e.titulo = 'Ya existe un artículo con ese título.'
  }

  if (!f.categoria.trim()) e.categoria = 'La categoría es obligatoria.'
  else if (f.categoria.trim().length > 50) e.categoria = 'Máximo 50 caracteres.'

  if (!f.autor.trim()) e.autor = 'El autor es obligatorio.'

  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.fecha)) e.fecha = 'Elige una fecha.'

  const minutos = Number(f.minutos)
  if (!Number.isInteger(minutos) || minutos < 1 || minutos > 120) e.minutos = 'Entre 1 y 120 minutos.'

  const imagen = f.imagen.trim()
  if (!imagen) e.imagen = 'Sube una foto o ingresa su ruta/URL.'
  else if (!imagenValida(imagen)) e.imagen = 'Usa una ruta (/images/...), una URL (http...) o sube un archivo.'

  const resumen = f.resumen.trim()
  if (resumen.length < 20 || resumen.length > 400) e.resumen = 'El resumen debe tener entre 20 y 400 caracteres.'

  const parrafos = separarParrafos(f.contenido)
  if (parrafos.length === 0 || f.contenido.trim().length < 100) e.contenido = 'Escribe al menos 100 caracteres de contenido.'
  else if (parrafos.length > 40) e.contenido = 'El artículo admite hasta 40 párrafos.'
  return e
}

export default function BlogForm({ blog, blogs, onGuardar, onCerrar }) {
  const editando = blog && blog.id ? blog : null
  const [form, setForm] = useState(() => (editando ? desdeBlog(editando) : vacio()))
  // Los minutos se calculan solos hasta que el admin los cambia a mano
  const [minutosManual, setMinutosManual] = useState(Boolean(editando))
  const [errores, setErrores] = useState({})
  const [errorApi, setErrorApi] = useState('')
  const [guardando, setGuardando] = useState(false)

  const categorias = [...new Set(blogs.map((b) => b.categoria).filter(Boolean))]
  const parrafos = separarParrafos(form.contenido)
  const palabras = contarPalabras(form.contenido)

  const cambiar = (e) => {
    const { name, value } = e.target
    if (name === 'minutos') setMinutosManual(true)
    setForm((f) => {
      const nuevo = { ...f, [name]: value }
      if (name === 'contenido' && !minutosManual) nuevo.minutos = String(minutosLectura(value))
      return nuevo
    })
    if (errores[name]) setErrores((err) => ({ ...err, [name]: undefined }))
  }

  const recalcular = () => {
    setMinutosManual(false)
    setForm((f) => ({ ...f, minutos: String(minutosLectura(f.contenido)) }))
  }

  const subirFoto = async (e) => {
    const archivo = e.target.files?.[0]
    if (!archivo) return
    try {
      const dataUrl = await fotoADataUrl(archivo, 1200)
      setForm((f) => ({ ...f, imagen: dataUrl }))
      setErrores((err) => ({ ...err, imagen: undefined }))
    } catch (err) {
      setErrores((prev) => ({ ...prev, imagen: err.message }))
    }
  }

  const enviar = async (e) => {
    e.preventDefault()
    const err = validar(form, blogs, editando)
    setErrores(err)
    if (Object.keys(err).length > 0) return

    const datos = {
      titulo: form.titulo.trim(),
      categoria: form.categoria.trim(),
      autor: form.autor.trim(),
      fecha: form.fecha,
      minutos: Number(form.minutos),
      imagen: form.imagen.trim(),
      alt: form.alt.trim() || form.titulo.trim(),
      resumen: form.resumen.trim(),
      contenido: parrafos
    }

    try {
      setGuardando(true)
      setErrorApi('')
      await onGuardar(datos, editando)
    } catch (error) {
      setErrorApi(error.message || 'No se pudo guardar el artículo.')
      setGuardando(false)
    }
  }

  const campo = (name, label, props = {}) => (
    <div className="form-group">
      <label htmlFor={`bf-${name}`}>{label}</label>
      <input
        id={`bf-${name}`}
        name={name}
        value={form[name]}
        onChange={cambiar}
        className={errores[name] ? 'input-error' : ''}
        aria-invalid={Boolean(errores[name])}
        {...props}
      />
      {errores[name] && <p className="campo-error">{errores[name]}</p>}
    </div>
  )

  const usaArchivo = form.imagen.startsWith('data:')

  return (
    <Modal show onHide={onCerrar} size="lg" centered backdrop="static" scrollable className="admin-modal">
      <form onSubmit={enviar} noValidate className="bf-form">
        <Modal.Header closeButton>
          <Modal.Title as="h5">{editando ? 'Editar artículo' : 'Nuevo artículo'}</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <div className="row gx-3">
            <div className="col-12">{campo('titulo', 'Título *', { maxLength: 200 })}</div>

            <div className="col-12 col-md-4">
              {campo('categoria', 'Categoría *', { list: 'bf-categorias', maxLength: 50, autoComplete: 'off' })}
            </div>
            <div className="col-12 col-md-3">{campo('autor', 'Autor *', { maxLength: 100, autoComplete: 'name' })}</div>
            <div className="col-7 col-md-3">{campo('fecha', 'Fecha *', { type: 'date' })}</div>
            <div className="col-5 col-md-2">
              {campo('minutos', 'Lectura (min) *', { type: 'number', min: 1, max: 120 })}
            </div>

            <div className="col-12">
              <div className="form-group">
                <label htmlFor="bf-imagen">Imagen de portada *</label>
                <div className="pf-foto">
                  <div className="pf-foto-preview bf-portada">
                    {form.imagen && imagenValida(form.imagen) ? (
                      <img src={form.imagen} alt="Vista previa de la portada" />
                    ) : (
                      <span>Sin foto</span>
                    )}
                  </div>
                  <div className="pf-foto-campos">
                    <input
                      id="bf-imagen"
                      name="imagen"
                      value={usaArchivo ? 'Foto subida desde tu equipo' : form.imagen}
                      onChange={cambiar}
                      readOnly={usaArchivo}
                      placeholder="/images/blog/mi_foto.jpg o https://..."
                      className={errores.imagen ? 'input-error' : ''}
                    />
                    <input
                      id="bf-alt"
                      name="alt"
                      value={form.alt}
                      onChange={cambiar}
                      maxLength={150}
                      placeholder="Describe la foto (para lectores de pantalla)"
                      aria-label="Descripción de la foto"
                    />
                    <div className="pf-foto-botones">
                      <label className="btn btn-small mb-0">
                        Subir archivo
                        <input type="file" accept="image/*" hidden onChange={subirFoto} />
                      </label>
                      {usaArchivo && (
                        <button type="button" className="btn btn-small" onClick={() => setForm((f) => ({ ...f, imagen: '' }))}>
                          Usar ruta/URL
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                {errores.imagen && <p className="campo-error">{errores.imagen}</p>}
              </div>
            </div>

            <div className="col-12">
              <div className="form-group">
                <label htmlFor="bf-resumen">Resumen *</label>
                <textarea
                  id="bf-resumen"
                  name="resumen"
                  rows="2"
                  maxLength={400}
                  placeholder="Una o dos frases que inviten a leer. Se muestra en la tarjeta del blog."
                  value={form.resumen}
                  onChange={cambiar}
                  className={errores.resumen ? 'input-error' : ''}
                />
                <small className="bf-ayuda">{form.resumen.trim().length}/400</small>
                {errores.resumen && <p className="campo-error">{errores.resumen}</p>}
              </div>
            </div>

            <div className="col-12">
              <div className="form-group">
                <label htmlFor="bf-contenido">Contenido *</label>
                <textarea
                  id="bf-contenido"
                  name="contenido"
                  rows="10"
                  placeholder={'Escribe el artículo aquí.\n\nDeja una línea en blanco para empezar un nuevo párrafo.'}
                  value={form.contenido}
                  onChange={cambiar}
                  className={errores.contenido ? 'input-error' : ''}
                />
                <small className="bf-ayuda">
                  {parrafos.length} párrafo(s) · {palabras} palabras · ~{minutosLectura(form.contenido)} min de lectura
                  {minutosManual && Number(form.minutos) !== minutosLectura(form.contenido) && (
                    <button type="button" className="bf-recalcular" onClick={recalcular}>
                      usar este cálculo
                    </button>
                  )}
                </small>
                {errores.contenido && <p className="campo-error">{errores.contenido}</p>}
              </div>
            </div>
          </div>

          <datalist id="bf-categorias">
            {categorias.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>

          {errorApi && <div className="alert alert-danger mb-0">{errorApi}</div>}
        </Modal.Body>

        <Modal.Footer>
          <button type="button" className="btn btn-small" onClick={onCerrar} disabled={guardando}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={guardando}>
            {guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Publicar artículo'}
          </button>
        </Modal.Footer>
      </form>
    </Modal>
  )
}
