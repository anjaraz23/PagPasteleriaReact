import { Fragment, useCallback, useEffect, useState } from 'react'
import { useProductos } from '../../context/ProductosContext.jsx'
import { formatoCLP } from '../../context/CarritoContext.jsx'
import { compraService, usuarioService } from '../../services/creamyServices.js'
import PedidoForm from './PedidoForm.jsx'
import Aviso from './Aviso.jsx'
import { ESTADOS_PEDIDO, METODOS_PAGO, formatoFecha } from './comunes.js'

const claseEstado = (estado) =>
  'estado-' + (estado || 'Confirmado').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-')

export default function AdminPedidos() {
  const { productos } = useProductos()
  const [pedidos, setPedidos] = useState([])
  const [usuarios, setUsuarios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [abierto, setAbierto] = useState(null)
  const [creando, setCreando] = useState(false)
  const [aviso, setAviso] = useState(null)

  const cargar = useCallback(async () => {
    try {
      setCargando(true)
      setPedidos(await compraService.obtenerPedidos())
    } catch (err) {
      setAviso({ tipo: 'error', texto: err.message })
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargar()
    // La lista de usuarios solo sirve para autocompletar al crear pedidos
    usuarioService.obtenerTodos().then(setUsuarios).catch(() => setUsuarios([]))
  }, [cargar])

  const texto = busqueda.trim().toLowerCase()
  const visibles = pedidos.filter((p) => {
    if (filtroEstado !== 'todos' && (p.estado || 'Confirmado') !== filtroEstado) return false
    return (
      (p.numero || '').toLowerCase().includes(texto) ||
      (p.usuarioEmail || '').toLowerCase().includes(texto) ||
      (p.usuarioNombre || '').toLowerCase().includes(texto)
    )
  })

  const conteo = (estado) => pedidos.filter((p) => (p.estado || 'Confirmado') === estado).length
  const pendientes = pedidos.filter((p) => !['Entregado', 'Cancelado'].includes(p.estado)).length

  const cambiarEstado = async (p, estado) => {
    const anterior = p.estado
    setPedidos((lista) => lista.map((x) => (x.id === p.id ? { ...x, estado } : x)))
    try {
      await compraService.actualizarPedido(p.id, { estado })
      setAviso({ tipo: 'ok', texto: `Pedido ${p.numero} ahora está "${estado}".` })
    } catch (err) {
      setPedidos((lista) => lista.map((x) => (x.id === p.id ? { ...x, estado: anterior } : x)))
      setAviso({ tipo: 'error', texto: err.message })
    }
  }

  const borrar = async (p) => {
    if (!window.confirm(`¿Eliminar el pedido ${p.numero}? Esta acción no se puede deshacer.`)) return
    try {
      await compraService.eliminarPedido(p.id)
      setPedidos((lista) => lista.filter((x) => x.id !== p.id))
      setAviso({ tipo: 'ok', texto: `Pedido ${p.numero} eliminado.` })
    } catch (err) {
      setAviso({ tipo: 'error', texto: err.message })
    }
  }

  const crear = async (pedido) => {
    const creado = await compraService.crearPedido(pedido)
    setCreando(false)
    setAviso({ tipo: 'ok', texto: `Pedido ${creado?.numero || ''} creado.` })
    await cargar()
  }

  return (
    <section>
      <div className="admin-barra">
        <div>
          <h1 className="admin-titulo">Pedidos</h1>
          <p className="admin-subtitulo">
            {pedidos.length} pedidos · {pendientes} por completar
          </p>
        </div>
        <div className="admin-acciones">
          <button type="button" className="btn btn-small" onClick={cargar} disabled={cargando}>
            {cargando ? 'Actualizando...' : 'Actualizar'}
          </button>
          <button type="button" className="btn btn-primary btn-compacto" onClick={() => setCreando(true)}>
            + Nuevo pedido
          </button>
        </div>
      </div>

      <Aviso aviso={aviso} onCerrar={() => setAviso(null)} />

      <div className="admin-chips" role="group" aria-label="Filtrar por estado">
        <button type="button" className={`chip ${filtroEstado === 'todos' ? 'activo' : ''}`} onClick={() => setFiltroEstado('todos')}>
          Todos <span>{pedidos.length}</span>
        </button>
        {ESTADOS_PEDIDO.map((s) => (
          <button key={s} type="button" className={`chip ${filtroEstado === s ? 'activo' : ''}`} onClick={() => setFiltroEstado(s)}>
            {s} <span>{conteo(s)}</span>
          </button>
        ))}
      </div>

      <div className="admin-filtros">
        <input
          type="search"
          className="input-admin buscar"
          placeholder="Buscar por número, cliente o correo..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      <div className="tabla-scroll">
        <table className="tabla-admin">
          <thead>
            <tr>
              <th>Pedido</th>
              <th>Cliente</th>
              <th>Entrega</th>
              <th>Total</th>
              <th>Estado</th>
              <th className="text-end">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {cargando && pedidos.length === 0 && (
              <tr><td colSpan="6" className="tabla-vacia">Cargando pedidos...</td></tr>
            )}
            {!cargando && visibles.length === 0 && (
              <tr><td colSpan="6" className="tabla-vacia">No hay pedidos que coincidan.</td></tr>
            )}
            {visibles.map((p) => (
              <Fragment key={p.id}>
                <tr className={abierto === p.id ? 'fila-abierta' : ''}>
                  <td className="celda-texto">
                    <strong>{p.numero}</strong>
                    <small>{formatoFecha(p.fecha)}</small>
                  </td>
                  <td className="celda-texto">
                    {p.usuarioNombre || '—'}
                    <small>{p.usuarioEmail}</small>
                  </td>
                  <td className="celda-texto">
                    {p.tipoEntrega === 'despacho' ? 'Despacho' : 'Retiro'}
                    <small>{METODOS_PAGO[p.metodoPago] || p.metodoPago}</small>
                  </td>
                  <td><strong>{formatoCLP(p.total)}</strong></td>
                  <td>
                    <select
                      className={`select-estado ${claseEstado(p.estado)}`}
                      value={p.estado || 'Confirmado'}
                      onChange={(e) => cambiarEstado(p, e.target.value)}
                      aria-label={`Estado del pedido ${p.numero}`}
                    >
                      {ESTADOS_PEDIDO.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="text-end">
                    <div className="acciones-fila">
                      <button
                        type="button"
                        className="btn btn-small"
                        aria-expanded={abierto === p.id}
                        onClick={() => setAbierto(abierto === p.id ? null : p.id)}
                      >
                        {abierto === p.id ? 'Ocultar' : 'Detalle'}
                      </button>
                      <button type="button" className="btn btn-small btn-peligro" onClick={() => borrar(p)}>Eliminar</button>
                    </div>
                  </td>
                </tr>
                {abierto === p.id && (
                  <tr className="fila-detalle">
                    <td colSpan="6">
                      <div className="pedido-detalle-admin">
                        <ul>
                          {(p.items || []).map((i, idx) => (
                            <li key={i.id || idx}>
                              <span>{i.cantidad} × {i.nombre}</span>
                              <span>{formatoCLP(i.precio * i.cantidad)}</span>
                            </li>
                          ))}
                        </ul>
                        <dl>
                          <dt>Subtotal</dt><dd>{formatoCLP(p.subtotal)}</dd>
                          <dt>Envío</dt><dd>{p.envio ? formatoCLP(p.envio) : 'Gratis'}</dd>
                          <dt>Entrega</dt>
                          <dd>{p.tipoEntrega === 'despacho' ? `${p.direccion || ''}${p.comuna ? `, ${p.comuna}` : ''}` : 'Retiro en tienda'}</dd>
                          <dt>Pago</dt>
                          <dd>{METODOS_PAGO[p.metodoPago] || p.metodoPago}{p.ultimos4 ? ` terminada en ${p.ultimos4}` : ''}</dd>
                        </dl>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {creando && (
        <PedidoForm
          usuarios={usuarios}
          productos={productos}
          onGuardar={crear}
          onCerrar={() => setCreando(false)}
        />
      )}
    </section>
  )
}
