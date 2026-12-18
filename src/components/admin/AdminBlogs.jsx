import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { contenidoService } from '../../services/creamyServices.js'
import { filtrarBlogs, formatoFecha } from '../../utils/blogs.js'
import BlogForm from './BlogForm.jsx'
import Aviso from './Aviso.jsx'

export default function AdminBlogs() {
  const [blogs, setBlogs] = useState([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [categoria, setCategoria] = useState('Todas')
  const [formulario, setFormulario] = useState(null)
  const [aviso, setAviso] = useState(null)

  const cargar = async () => {
    try {
      setBlogs(await contenidoService.obtenerBlogs())
    } catch (err) {
      setAviso({ tipo: 'error', texto: err.message })
    }
  }

  // Carga inicial (los setState ocurren al resolver la promesa, no dentro del efecto)
  useEffect(() => {
    contenidoService
      .obtenerBlogs()
      .then(setBlogs)
      .catch((err) => setAviso({ tipo: 'error', texto: err.message }))
      .finally(() => setCargando(false))
  }, [])

  const categorias = [...new Set(blogs.map((b) => b.categoria).filter(Boolean))].sort()
  const visibles = filtrarBlogs(blogs, { texto: busqueda, categoria })

  const guardar = async (datos, editando) => {
    if (editando) {
      await contenidoService.actualizarBlog(editando.id, datos)
      setAviso({ tipo: 'ok', texto: `Artículo "${datos.titulo}" actualizado.` })
    } else {
      await contenidoService.crearBlog(datos)
      setAviso({ tipo: 'ok', texto: `Artículo "${datos.titulo}" publicado.` })
    }
    setFormulario(null)
    await cargar()
  }

  const borrar = async (b) => {
    if (!window.confirm(`¿Eliminar el artículo "${b.titulo}"? Esta acción no se puede deshacer.`)) return
    try {
      await contenidoService.eliminarBlog(b.id)
      setAviso({ tipo: 'ok', texto: `Artículo "${b.titulo}" eliminado.` })
      await cargar()
    } catch (err) {
      setAviso({ tipo: 'error', texto: err.message })
    }
  }

  return (
    <section>
      <div className="admin-barra">
        <div>
          <h1 className="admin-titulo">Blog</h1>
          <p className="admin-subtitulo">
            {blogs.length} artículos · {categorias.length} categorías
          </p>
        </div>
        <div className="admin-acciones">
          <Link to="/blog" className="btn btn-small btn-compacto">Ver el blog</Link>
          <button type="button" className="btn btn-primary btn-compacto" onClick={() => setFormulario({})}>
            + Nuevo artículo
          </button>
        </div>
      </div>

      <Aviso aviso={aviso} onCerrar={() => setAviso(null)} />

      <div className="admin-filtros">
        <input
          type="search"
          className="input-admin buscar"
          placeholder="Buscar por título o resumen..."
          aria-label="Buscar artículos"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <select className="input-admin" value={categoria} onChange={(e) => setCategoria(e.target.value)} aria-label="Filtrar por categoría">
          <option value="Todas">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="tabla-scroll">
        <table className="tabla-admin">
          <thead>
            <tr>
              <th>Artículo</th>
              <th>Categoría</th>
              <th>Fecha</th>
              <th>Lectura</th>
              <th className="text-end">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {cargando && blogs.length === 0 && (
              <tr><td colSpan="5" className="tabla-vacia">Cargando artículos...</td></tr>
            )}
            {!cargando && visibles.length === 0 && (
              <tr><td colSpan="5" className="tabla-vacia">No hay artículos que coincidan.</td></tr>
            )}
            {visibles.map((b) => (
              <tr key={b.id}>
                <td className="celda-texto">
                  <div className="blog-admin-fila">
                    <img className="admin-miniatura" src={b.imagen} alt={b.alt || b.titulo} />
                    <div>
                      <strong>{b.titulo}</strong>
                      <small className="blog-admin-resumen">{b.resumen}</small>
                    </div>
                  </div>
                </td>
                <td><span className="etiqueta etiqueta-cliente">{b.categoria}</span></td>
                <td className="celda-texto">
                  {formatoFecha(b.fecha)}
                  <small>{b.autor}</small>
                </td>
                <td>{b.minutos} min</td>
                <td className="text-end">
                  <div className="acciones-fila">
                    <button type="button" className="btn btn-small" onClick={() => setFormulario(b)}>Editar</button>
                    <button type="button" className="btn btn-small btn-peligro" onClick={() => borrar(b)}>Eliminar</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {formulario && (
        <BlogForm blog={formulario} blogs={blogs} onGuardar={guardar} onCerrar={() => setFormulario(null)} />
      )}
    </section>
  )
}
