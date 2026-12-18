import { useCallback, useEffect, useState } from 'react'
import { useSesion } from '../../context/SesionContext.jsx'
import { usuarioService } from '../../services/creamyServices.js'
import UsuarioForm from './UsuarioForm.jsx'
import Aviso from './Aviso.jsx'
import { nombreCompleto } from './comunes.js'

export default function AdminUsuarios() {
  const { usuario: sesion } = useSesion()
  const [usuarios, setUsuarios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [filtroRol, setFiltroRol] = useState('todos')
  const [formulario, setFormulario] = useState(null)
  const [aviso, setAviso] = useState(null)

  const cargar = useCallback(async () => {
    try {
      setCargando(true)
      setUsuarios(await usuarioService.obtenerTodos())
    } catch (err) {
      setAviso({ tipo: 'error', texto: err.message })
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargar()
  }, [cargar])

  const esUnoMismo = (u) => u?.email?.toLowerCase() === sesion?.email?.toLowerCase()

  const texto = busqueda.trim().toLowerCase()
  const visibles = usuarios.filter((u) => {
    if (filtroRol !== 'todos' && u.role !== filtroRol) return false
    return (
      u.email.toLowerCase().includes(texto) ||
      nombreCompleto(u).toLowerCase().includes(texto) ||
      (u.run || '').toLowerCase().includes(texto)
    )
  })
  const admins = usuarios.filter((u) => u.role === 'admin').length

  const guardar = async (datos, editando) => {
    if (editando) {
      if (esUnoMismo(editando)) delete datos.role
      await usuarioService.actualizar(editando.id, datos)
      setAviso({ tipo: 'ok', texto: `Usuario ${datos.email} actualizado.` })
    } else {
      await usuarioService.crear(datos)
      setAviso({ tipo: 'ok', texto: `Usuario ${datos.email} creado.` })
    }
    setFormulario(null)
    await cargar()
  }

  const borrar = async (u) => {
    if (!window.confirm(`¿Eliminar al usuario ${u.email}? Esta acción no se puede deshacer.`)) return
    try {
      await usuarioService.eliminar(u.id)
      setAviso({ tipo: 'ok', texto: `Usuario ${u.email} eliminado.` })
      await cargar()
    } catch (err) {
      setAviso({ tipo: 'error', texto: err.message })
    }
  }

  return (
    <section>
      <div className="admin-barra">
        <div>
          <h1 className="admin-titulo">Usuarios</h1>
          <p className="admin-subtitulo">
            {usuarios.length} usuarios · {admins} administrador(es)
          </p>
        </div>
        <div className="admin-acciones">
          <button type="button" className="btn btn-primary btn-compacto" onClick={() => setFormulario({})}>
            + Nuevo usuario
          </button>
        </div>
      </div>

      <Aviso aviso={aviso} onCerrar={() => setAviso(null)} />

      <div className="admin-filtros">
        <input
          type="search"
          className="input-admin buscar"
          placeholder="Buscar por nombre, correo o RUN..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <select className="input-admin" value={filtroRol} onChange={(e) => setFiltroRol(e.target.value)} aria-label="Filtrar por rol">
          <option value="todos">Todos los roles</option>
          <option value="user">Clientes</option>
          <option value="admin">Administradores</option>
        </select>
      </div>

      <div className="tabla-scroll">
        <table className="tabla-admin">
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Rol</th>
              <th>RUN</th>
              <th>Ubicación</th>
              <th className="text-end">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {cargando && usuarios.length === 0 && (
              <tr><td colSpan="5" className="tabla-vacia">Cargando usuarios...</td></tr>
            )}
            {!cargando && visibles.length === 0 && (
              <tr><td colSpan="5" className="tabla-vacia">No hay usuarios que coincidan.</td></tr>
            )}
            {visibles.map((u) => (
              <tr key={u.id}>
                <td className="celda-texto">
                  <strong>{nombreCompleto(u) || 'Sin nombre'}{esUnoMismo(u) && ' (tú)'}</strong>
                  <small>{u.email}</small>
                </td>
                <td>
                  <span className={`etiqueta ${u.role === 'admin' ? 'etiqueta-admin' : 'etiqueta-cliente'}`}>
                    {u.role === 'admin' ? 'Administrador' : 'Cliente'}
                  </span>
                </td>
                <td>{u.run || '—'}</td>
                <td className="celda-texto">
                  {u.comuna ? (
                    <>
                      {u.comuna}
                      {u.direccion && <small>{u.direccion}</small>}
                    </>
                  ) : '—'}
                </td>
                <td className="text-end">
                  <div className="acciones-fila">
                    <button type="button" className="btn btn-small" onClick={() => setFormulario(u)}>Editar</button>
                    <button
                      type="button"
                      className="btn btn-small btn-peligro"
                      onClick={() => borrar(u)}
                      disabled={esUnoMismo(u)}
                      title={esUnoMismo(u) ? 'No puedes eliminar tu propia cuenta' : undefined}
                    >
                      Eliminar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {formulario && (
        <UsuarioForm
          usuario={formulario}
          esUnoMismo={esUnoMismo(formulario)}
          onGuardar={guardar}
          onCerrar={() => setFormulario(null)}
        />
      )}
    </section>
  )
}
