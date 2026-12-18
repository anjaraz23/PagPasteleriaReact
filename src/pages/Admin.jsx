import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useSesion } from '../context/SesionContext.jsx'
import AdminProductos from '../components/admin/AdminProductos.jsx'
import AdminUsuarios from '../components/admin/AdminUsuarios.jsx'
import AdminOrdenes from '../components/admin/AdminOrdenes.jsx'
import AdminBlogs from '../components/admin/AdminBlogs.jsx'
import '../css/admin.css'

const PESTANAS = [
  { id: 'productos', label: 'Administrar productos', Componente: AdminProductos },
  { id: 'usuarios', label: 'Administrar usuarios', Componente: AdminUsuarios },
  { id: 'pedidos', label: 'Administrar pedidos', Componente: AdminOrdenes },
  { id: 'blogs', label: 'Administrar blogs', Componente: AdminBlogs }
]

export default function Admin() {
  const { usuario, cerrarSesion } = useSesion()
  const navigate = useNavigate()
  // La pestaña activa va en la URL (?tab=usuarios) para que sobreviva a recargar la página
  const [params, setParams] = useSearchParams()

  const rol = (usuario?.role || usuario?.rol || '').toLowerCase()
  if (rol !== 'admin') {
    return <Navigate to={usuario ? '/' : '/login'} replace />
  }

  const activa = PESTANAS.find((p) => p.id === params.get('tab')) || PESTANAS[0]
  const { Componente } = activa

  const salir = () => {
    cerrarSesion()
    navigate('/')
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-logo" title="Volver al inicio">
          Cream<span>y</span>
          <small>Panel de administración</small>
        </Link>

        <nav className="admin-nav" aria-label="Secciones del panel">
          {PESTANAS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`admin-nav-item ${p.id === activa.id ? 'activo' : ''}`}
              aria-current={p.id === activa.id ? 'page' : undefined}
              onClick={() => setParams({ tab: p.id })}
            >
              <span aria-hidden="true">{p.icono}</span>
              {p.label}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-pie">
          <span className="admin-sesion" title={usuario.email}>{usuario.nombre || usuario.email}</span>
          <Link to="/" className="admin-nav-item">
            <span aria-hidden="true">🏠</span>
            Ir a la tienda
          </Link>
          <button type="button" className="admin-nav-item" onClick={salir}>
            <span aria-hidden="true">↩</span>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="admin-contenido">
        <Componente key={activa.id} />
      </main>
    </div>
  )
}
