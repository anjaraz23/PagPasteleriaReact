import { useState } from 'react'
import { Modal } from 'react-bootstrap'
import regiones from '../../data/regiones.js'
import { validarRun } from '../../utils/validaciones.js'

const vacio = {
  email: '', password: '', role: 'user', nombre: '', apellidos: '',
  run: '', region: '', comuna: '', direccion: ''
}

const desdeUsuario = (u) => ({
  email: u.email || '',
  password: '',
  role: u.role === 'admin' ? 'admin' : 'user',
  nombre: u.nombre || '',
  apellidos: u.apellidos || '',
  run: u.run || '',
  region: u.region || '',
  comuna: u.comuna || '',
  direccion: u.direccion || ''
})

function validar(f, editando) {
  const e = {}
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) e.email = 'Ingresa un correo válido.'
  if (!editando || f.password) {
    if (f.password.length < 4) e.password = 'La contraseña debe tener al menos 4 caracteres.'
  }
  if (!f.nombre.trim()) e.nombre = 'El nombre es obligatorio.'
  if (f.run.trim() && !validarRun(f.run.trim())) e.run = 'RUN no válido (sin puntos ni guion, ej: 19011022K).'
  return e
}

export default function UsuarioForm({ usuario, esUnoMismo, onGuardar, onCerrar }) {
  const editando = usuario && usuario.id ? usuario : null
  const [form, setForm] = useState(() => (editando ? desdeUsuario(editando) : vacio))
  const [errores, setErrores] = useState({})
  const [errorApi, setErrorApi] = useState('')
  const [guardando, setGuardando] = useState(false)

  const region = regiones.find((r) => r.nombre === form.region)
  const comunas = region ? region.comunas : []

  const cambiar = (e) => {
    const { name, value } = e.target
    setForm((f) => (name === 'region' ? { ...f, region: value, comuna: '' } : { ...f, [name]: value }))
  }

  const enviar = async (e) => {
    e.preventDefault()
    const err = validar(form, editando)
    setErrores(err)
    if (Object.keys(err).length > 0) return

    const datos = {
      email: form.email.trim().toLowerCase(),
      role: form.role,
      nombre: form.nombre.trim(),
      apellidos: form.apellidos.trim(),
      run: form.run.trim().toUpperCase(),
      region: form.region,
      comuna: form.comuna,
      direccion: form.direccion.trim()
    }
    if (form.password) datos.password = form.password

    try {
      setGuardando(true)
      setErrorApi('')
      await onGuardar(datos, editando)
    } catch (error) {
      setErrorApi(error.message || 'No se pudo guardar el usuario.')
      setGuardando(false)
    }
  }

  const campo = (name, label, props = {}) => (
    <div className="form-group">
      <label htmlFor={`uf-${name}`}>{label}</label>
      <input
        id={`uf-${name}`}
        name={name}
        value={form[name]}
        onChange={cambiar}
        className={errores[name] ? 'input-error' : ''}
        {...props}
      />
      {errores[name] && <p className="campo-error">{errores[name]}</p>}
    </div>
  )

  return (
    <Modal show onHide={onCerrar} size="lg" centered backdrop="static" className="admin-modal">
      <form onSubmit={enviar} noValidate>
        <Modal.Header closeButton>
          <Modal.Title as="h5">{editando ? `Editar usuario ${editando.email}` : 'Nuevo usuario'}</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <div className="row gx-3">
            <div className="col-12 col-md-6">{campo('email', 'Correo *', { type: 'email', maxLength: 100 })}</div>
            <div className="col-12 col-md-6">
              {campo('password', editando ? 'Nueva contraseña (opcional)' : 'Contraseña *', {
                type: 'password',
                maxLength: 50,
                autoComplete: 'new-password',
                placeholder: editando ? 'Déjala vacía para no cambiarla' : ''
              })}
            </div>

            <div className="col-12 col-md-6">{campo('nombre', 'Nombre *', { maxLength: 50 })}</div>
            <div className="col-12 col-md-6">{campo('apellidos', 'Apellidos', { maxLength: 100 })}</div>

            <div className="col-12 col-md-6">{campo('run', 'RUN', { maxLength: 9, placeholder: 'Ej: 19011022K' })}</div>
            <div className="col-12 col-md-6">
              <div className="form-group">
                <label htmlFor="uf-role">Rol</label>
                <select id="uf-role" name="role" value={form.role} onChange={cambiar} disabled={esUnoMismo}>
                  <option value="user">Cliente</option>
                  <option value="admin">Administrador</option>
                </select>
                {esUnoMismo && <p className="form-text">No puedes cambiar tu propio rol.</p>}
              </div>
            </div>

            <div className="col-12 col-md-6">
              <div className="form-group">
                <label htmlFor="uf-region">Región</label>
                <select id="uf-region" name="region" value={form.region} onChange={cambiar}>
                  <option value="">Sin región</option>
                  {regiones.map((r) => (
                    <option key={r.nombre} value={r.nombre}>{r.nombre}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="col-12 col-md-6">
              <div className="form-group">
                <label htmlFor="uf-comuna">Comuna</label>
                <select id="uf-comuna" name="comuna" value={form.comuna} onChange={cambiar} disabled={!region}>
                  <option value="">{region ? 'Selecciona una comuna' : 'Primero elige una región'}</option>
                  {comunas.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="col-12">{campo('direccion', 'Dirección', { maxLength: 300 })}</div>
          </div>

          {errorApi && <div className="alert alert-danger mb-0">{errorApi}</div>}
        </Modal.Body>

        <Modal.Footer>
          <button type="button" className="btn btn-small" onClick={onCerrar} disabled={guardando}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={guardando}>
            {guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Crear usuario'}
          </button>
        </Modal.Footer>
      </form>
    </Modal>
  )
}
