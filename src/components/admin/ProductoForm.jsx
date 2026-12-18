import { useState } from 'react'
import { Modal } from 'react-bootstrap'
import { ETIQUETAS, detalleDesde, fotoADataUrl, imagenValida, ingredientesDe } from './comunes.js'

const NUEVA = '__nueva__'

const vacio = {
  nombre: '',
  categoria: '',
  tag: 'Nuevo',
  precio: '',
  descuento: '0',
  stock: '20',
  imagen: '',
  descripcion: '',
  ingredientes: ''
}

const desdeProducto = (p) => ({
  nombre: p.nombre || '',
  categoria: p.categoria || '',
  tag: p.tag || '',
  precio: String(p.precioOriginal ?? p.precio ?? ''),
  descuento: String(p.descuento ?? 0),
  stock: String(p.stock ?? 0),
  imagen: p.imagen || '',
  descripcion: p.descripcion || '',
  ingredientes: ingredientesDe(p.detalle)
})

function validar(f, productos, editando) {
  const e = {}
  const nombre = f.nombre.trim()
  if (nombre.length < 3 || nombre.length > 60) e.nombre = 'El nombre debe tener entre 3 y 60 caracteres.'
  else if (productos.some((p) => p.id !== editando?.id && p.nombre.toLowerCase() === nombre.toLowerCase())) {
    e.nombre = 'Ya existe un producto con ese nombre.'
  }

  if (!f.categoria.trim()) e.categoria = 'La categoría es obligatoria.'
  if (!editando && !f.tag) e.tag = 'Elige una etiqueta.'

  const precio = Number(f.precio)
  if (!Number.isInteger(precio) || precio < 1 || precio > 1000000) e.precio = 'Ingresa un precio entero entre 1 y 1.000.000.'

  const descuento = Number(f.descuento)
  if (!Number.isInteger(descuento) || descuento < 0 || descuento > 90) e.descuento = 'El descuento va de 0 a 90.'

  const stock = Number(f.stock)
  if (f.stock === '' || !Number.isInteger(stock) || stock < 0 || stock > 100000) e.stock = 'El stock va de 0 a 100.000.'

  const imagen = f.imagen.trim()
  if (!imagen) e.imagen = 'Sube una foto o ingresa su ruta/URL.'
  else if (!imagenValida(imagen)) e.imagen = 'Usa una ruta (/images/...), una URL (http...) o sube un archivo.'

  if (f.descripcion.trim().length < 10) e.descripcion = 'La descripción debe tener al menos 10 caracteres.'
  if (!f.ingredientes.trim()) e.ingredientes = 'Indica los ingredientes.'
  return e
}

export default function ProductoForm({ producto, productos, onGuardar, onCerrar }) {
  const editando = producto && producto.id ? producto : null
  const [form, setForm] = useState(() => (editando ? desdeProducto(editando) : vacio))
  const [errores, setErrores] = useState({})
  const [errorApi, setErrorApi] = useState('')
  const [guardando, setGuardando] = useState(false)

  const categorias = [...new Set(productos.map((p) => p.categoria).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'es')
  )
  // Se elige de la lista; "Nueva categoría..." muestra un campo para escribirla
  const [categoriaNueva, setCategoriaNueva] = useState(false)

  const elegirCategoria = (e) => {
    const valor = e.target.value
    if (valor === NUEVA) {
      setCategoriaNueva(true)
      setForm((f) => ({ ...f, categoria: '' }))
    } else {
      setForm((f) => ({ ...f, categoria: valor }))
    }
    setErrores((err) => ({ ...err, categoria: undefined }))
  }

  const volverALista = () => {
    setCategoriaNueva(false)
    setForm((f) => ({ ...f, categoria: '' }))
  }
  const precioFinal = Math.round((Number(form.precio) || 0) * (1 - (Number(form.descuento) || 0) / 100))

  const cambiar = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const subirFoto = async (e) => {
    const archivo = e.target.files?.[0]
    if (!archivo) return
    try {
      const dataUrl = await fotoADataUrl(archivo)
      setForm((f) => ({ ...f, imagen: dataUrl }))
      setErrores((err) => ({ ...err, imagen: undefined }))
    } catch (err) {
      setErrores((prev) => ({ ...prev, imagen: err.message }))
    }
  }

  const enviar = async (e) => {
    e.preventDefault()
    const err = validar(form, productos, editando)
    setErrores(err)
    if (Object.keys(err).length > 0) return

    const datos = {
      nombre: form.nombre.trim(),
      categoria: form.categoria.trim(),
      tag: form.tag || null,
      precio: Number(form.precio),
      descuento: Number(form.descuento),
      stock: Number(form.stock),
      imagen: form.imagen.trim(),
      alt: form.nombre.trim(),
      descripcion: form.descripcion.trim(),
      detalle: detalleDesde(form.ingredientes)
    }

    try {
      setGuardando(true)
      setErrorApi('')
      await onGuardar(datos, editando)
    } catch (error) {
      setErrorApi(error.message || 'No se pudo guardar el producto.')
      setGuardando(false)
    }
  }

  const campo = (name, label, props = {}) => (
    <div className="form-group">
      <label htmlFor={`pf-${name}`}>{label}</label>
      <input
        id={`pf-${name}`}
        name={name}
        value={form[name]}
        onChange={cambiar}
        className={errores[name] ? 'input-error' : ''}
        {...props}
      />
      {errores[name] && <p className="campo-error">{errores[name]}</p>}
    </div>
  )

  const usaArchivo = form.imagen.startsWith('data:')

  return (
    <Modal show onHide={onCerrar} size="lg" centered backdrop="static" className="admin-modal">
      <form onSubmit={enviar} noValidate>
        <Modal.Header closeButton>
          <Modal.Title as="h5">{editando ? `Editar "${editando.nombre}"` : 'Nuevo producto'}</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <div className="row gx-3">
            <div className="col-12 col-md-7">{campo('nombre', 'Nombre *', { maxLength: 60 })}</div>
            <div className="col-12 col-md-5">
              <div className="form-group">
                <label htmlFor="pf-categoria">Categoría *</label>
                {categoriaNueva ? (
                  <div className="pf-categoria-nueva">
                    <input
                      id="pf-categoria"
                      name="categoria"
                      value={form.categoria}
                      onChange={cambiar}
                      maxLength={50}
                      placeholder="Ej: Cupcakes"
                      autoComplete="off"
                      autoFocus
                      className={errores.categoria ? 'input-error' : ''}
                    />
                    <button type="button" className="btn btn-small" onClick={volverALista}>
                      Elegir de la lista
                    </button>
                  </div>
                ) : (
                  <select
                    id="pf-categoria"
                    name="categoria"
                    value={form.categoria}
                    onChange={elegirCategoria}
                    className={errores.categoria ? 'input-error' : ''}
                  >
                    <option value="" disabled>Elige una categoría</option>
                    {categorias.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                    <option value={NUEVA}>+ Nueva categoría...</option>
                  </select>
                )}
                {errores.categoria && <p className="campo-error">{errores.categoria}</p>}
              </div>
            </div>

            <div className="col-6 col-md-3">{campo('precio', 'Precio base ($) *', { type: 'number', min: 1, step: 10 })}</div>
            <div className="col-6 col-md-2">{campo('descuento', 'Desc. (%)', { type: 'number', min: 0, max: 90 })}</div>
            <div className="col-6 col-md-3">{campo('stock', 'Stock (unid.) *', { type: 'number', min: 0, step: 1 })}</div>
            <div className="col-6 col-md-4">
              <div className="form-group">
                <label htmlFor="pf-tag">Etiqueta {editando ? '' : '*'}</label>
                <select id="pf-tag" name="tag" value={form.tag} onChange={cambiar} className={errores.tag ? 'input-error' : ''}>
                  {editando && <option value="">Sin etiqueta</option>}
                  {!editando && <option value="" disabled>Elige una etiqueta</option>}
                  {ETIQUETAS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                {errores.tag && <p className="campo-error">{errores.tag}</p>}
              </div>
            </div>

            <div className="col-12">
              <p className="pf-precio-final">
                Precio final: <strong>${precioFinal.toLocaleString('es-CL')}</strong>
                {Number(form.descuento) > 0 && <span> (con {form.descuento}% de descuento)</span>}
              </p>
            </div>

            <div className="col-12">
              <div className="form-group">
                <label htmlFor="pf-imagen">Foto *</label>
                <div className="pf-foto">
                  <div className="pf-foto-preview">
                    {form.imagen && imagenValida(form.imagen) ? (
                      <img src={form.imagen} alt="Vista previa" />
                    ) : (
                      <span>Sin foto</span>
                    )}
                  </div>
                  <div className="pf-foto-campos">
                    <input
                      id="pf-imagen"
                      name="imagen"
                      value={usaArchivo ? 'Foto subida desde tu equipo' : form.imagen}
                      onChange={cambiar}
                      readOnly={usaArchivo}
                      placeholder="/images/comida/mi_torta.jpg o https://..."
                      className={errores.imagen ? 'input-error' : ''}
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
                <label htmlFor="pf-descripcion">Descripción *</label>
                <textarea
                  id="pf-descripcion"
                  name="descripcion"
                  rows="3"
                  value={form.descripcion}
                  onChange={cambiar}
                  className={errores.descripcion ? 'input-error' : ''}
                />
                {errores.descripcion && <p className="campo-error">{errores.descripcion}</p>}
              </div>
            </div>

            <div className="col-12">
              <div className="form-group">
                <label htmlFor="pf-ingredientes">Ingredientes *</label>
                <textarea
                  id="pf-ingredientes"
                  name="ingredientes"
                  rows="2"
                  placeholder="Harina de trigo, huevos, azúcar..."
                  value={form.ingredientes}
                  onChange={cambiar}
                  className={errores.ingredientes ? 'input-error' : ''}
                />
                {errores.ingredientes && <p className="campo-error">{errores.ingredientes}</p>}
              </div>
            </div>
          </div>

          {errorApi && <div className="alert alert-danger mb-0">{errorApi}</div>}
        </Modal.Body>

        <Modal.Footer>
          <button type="button" className="btn btn-small" onClick={onCerrar} disabled={guardando}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={guardando}>
            {guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Agregar producto'}
          </button>
        </Modal.Footer>
      </form>
    </Modal>
  )
}
