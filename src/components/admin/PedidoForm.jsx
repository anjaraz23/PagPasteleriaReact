import { useState } from 'react'
import { Modal } from 'react-bootstrap'
import { formatoCLP } from '../../context/CarritoContext.jsx'
import { ENVIO_DESPACHO } from '../../utils/pago.js'
import { COMUNAS_RM } from '../../data/comunas.js'
import { ESTADOS_PEDIDO, METODOS_PAGO, nombreCompleto } from './comunes.js'

export default function PedidoForm({ usuarios, productos, onGuardar, onCerrar }) {
  const [email, setEmail] = useState('')
  const [nombreCliente, setNombreCliente] = useState('')
  const [items, setItems] = useState([])
  const [productoId, setProductoId] = useState('')
  const [cantidad, setCantidad] = useState(1)
  const [tipoEntrega, setTipoEntrega] = useState('retiro')
  const [direccion, setDireccion] = useState('')
  const [comuna, setComuna] = useState('')
  const [metodoPago, setMetodoPago] = useState('efectivo')
  const [estado, setEstado] = useState('Confirmado')
  const [errores, setErrores] = useState({})
  const [errorApi, setErrorApi] = useState('')
  const [guardando, setGuardando] = useState(false)

  const subtotal = items.reduce((acc, i) => acc + i.precio * i.cantidad, 0)
  const envio = tipoEntrega === 'despacho' ? ENVIO_DESPACHO : 0

  // Al elegir un cliente registrado se completan sus datos de despacho
  const elegirCliente = (valor) => {
    setEmail(valor)
    const u = usuarios.find((x) => x.email === valor)
    if (u) {
      setNombreCliente(nombreCompleto(u))
      setDireccion(u.direccion || '')
      setComuna(COMUNAS_RM.includes(u.comuna) ? u.comuna : '')
    }
  }

  const cambiarEntrega = (valor) => {
    setTipoEntrega(valor)
    if (valor === 'despacho' && metodoPago === 'efectivo') setMetodoPago('transferencia')
  }

  const agregarItem = () => {
    const p = productos.find((x) => String(x.id) === productoId)
    const n = parseInt(cantidad, 10)
    if (!p || !n || n < 1) return
    const yaPedido = items.find((i) => i.productoId === p.id)?.cantidad ?? 0
    if (typeof p.stock === 'number' && yaPedido + n > p.stock) {
      setErrores((e) => ({ ...e, items: `Solo hay ${p.stock} unidades de "${p.nombre}" en stock.` }))
      return
    }
    setItems((prev) =>
      prev.some((i) => i.productoId === p.id)
        ? prev.map((i) => (i.productoId === p.id ? { ...i, cantidad: i.cantidad + n } : i))
        : [...prev, { productoId: p.id, nombre: p.nombre, precio: p.precio, cantidad: n, imagen: p.imagen }]
    )
    setProductoId('')
    setCantidad(1)
    setErrores((e) => ({ ...e, items: undefined }))
  }

  const cambiarCantidad = (id, valor) => {
    const n = parseInt(valor, 10)
    setItems((prev) => prev.map((i) => (i.productoId === id ? { ...i, cantidad: n > 0 ? n : 1 } : i)))
  }

  const enviar = async (e) => {
    e.preventDefault()
    const err = {}
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) err.email = 'Elige un cliente o escribe un correo válido.'
    if (items.length === 0) err.items = 'Agrega al menos un producto.'
    if (tipoEntrega === 'despacho' && !direccion.trim()) err.direccion = 'La dirección es obligatoria para despacho.'
    if (tipoEntrega === 'despacho' && !comuna) err.comuna = 'Elige la comuna de despacho.'
    setErrores(err)
    if (Object.keys(err).length > 0) return

    const pedido = {
      usuarioEmail: email.trim().toLowerCase(),
      usuarioNombre: nombreCliente.trim() || null,
      items: items.map((i) => ({
        ...i,
        imagen: i.imagen?.startsWith('data:') ? null : i.imagen
      })),
      subtotal,
      envio,
      total: subtotal + envio,
      tipoEntrega,
      direccion: tipoEntrega === 'despacho' ? direccion.trim() : null,
      comuna: tipoEntrega === 'despacho' ? comuna.trim() : null,
      metodoPago,
      estado
    }

    try {
      setGuardando(true)
      setErrorApi('')
      await onGuardar(pedido)
    } catch (error) {
      setErrorApi(error.message || 'No se pudo crear el pedido.')
      setGuardando(false)
    }
  }

  return (
    <Modal show onHide={onCerrar} size="lg" centered backdrop="static" className="admin-modal">
      <form onSubmit={enviar} noValidate>
        <Modal.Header closeButton>
          <Modal.Title as="h5">Nuevo pedido</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <h6 className="admin-modal-seccion">Cliente</h6>
          <div className="row gx-3">
            <div className="col-12 col-md-6">
              <div className="form-group">
                <label htmlFor="pd-email">Correo del cliente *</label>
                <input
                  id="pd-email"
                  list="pd-usuarios"
                  value={email}
                  onChange={(e) => elegirCliente(e.target.value)}
                  placeholder="Busca un usuario o escribe un correo"
                  className={errores.email ? 'input-error' : ''}
                />
                <datalist id="pd-usuarios">
                  {usuarios.map((u) => (
                    <option key={u.id} value={u.email}>{nombreCompleto(u)}</option>
                  ))}
                </datalist>
                {errores.email && <p className="campo-error">{errores.email}</p>}
              </div>
            </div>
            <div className="col-12 col-md-6">
              <div className="form-group">
                <label htmlFor="pd-nombre">Nombre del cliente</label>
                <input id="pd-nombre" value={nombreCliente} onChange={(e) => setNombreCliente(e.target.value)} maxLength={150} />
              </div>
            </div>
          </div>

          <h6 className="admin-modal-seccion">Productos</h6>
          <div className="pd-agregar">
            <select value={productoId} onChange={(e) => setProductoId(e.target.value)} aria-label="Producto">
              <option value="">Selecciona un producto</option>
              {productos.map((p) => (
                <option key={p.id} value={p.id} disabled={p.stock === 0}>
                  {p.nombre} · {formatoCLP(p.precio)} · {p.stock === 0 ? 'agotado' : `stock ${p.stock ?? '?'}`}
                </option>
              ))}
            </select>
            <input type="number" min="1" value={cantidad} onChange={(e) => setCantidad(e.target.value)} aria-label="Cantidad" />
            <button type="button" className="btn btn-small" onClick={agregarItem} disabled={!productoId}>Agregar</button>
          </div>
          {errores.items && <p className="campo-error">{errores.items}</p>}

          {items.length > 0 && (
            <ul className="pd-items">
              {items.map((i) => (
                <li key={i.productoId}>
                  <span className="pd-item-nombre">{i.nombre}</span>
                  <input
                    type="number"
                    min="1"
                    value={i.cantidad}
                    onChange={(e) => cambiarCantidad(i.productoId, e.target.value)}
                    aria-label={`Cantidad de ${i.nombre}`}
                  />
                  <span>{formatoCLP(i.precio * i.cantidad)}</span>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label={`Quitar ${i.nombre}`}
                    onClick={() => setItems((prev) => prev.filter((x) => x.productoId !== i.productoId))}
                  />
                </li>
              ))}
            </ul>
          )}

          <h6 className="admin-modal-seccion">Entrega y pago</h6>
          <div className="row gx-3">
            <div className="col-12 col-md-4">
              <div className="form-group">
                <label htmlFor="pd-entrega">Entrega</label>
                <select id="pd-entrega" value={tipoEntrega} onChange={(e) => cambiarEntrega(e.target.value)}>
                  <option value="retiro">Retiro en tienda</option>
                  <option value="despacho">Despacho (+{formatoCLP(ENVIO_DESPACHO)})</option>
                </select>
              </div>
            </div>
            <div className="col-12 col-md-4">
              <div className="form-group">
                <label htmlFor="pd-pago">Método de pago</label>
                <select id="pd-pago" value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)}>
                  {Object.entries(METODOS_PAGO)
                    .filter(([valor]) => !(valor === 'efectivo' && tipoEntrega === 'despacho'))
                    .map(([valor, label]) => (
                      <option key={valor} value={valor}>{label}</option>
                    ))}
                </select>
              </div>
            </div>
            <div className="col-12 col-md-4">
              <div className="form-group">
                <label htmlFor="pd-estado">Estado inicial</label>
                <select id="pd-estado" value={estado} onChange={(e) => setEstado(e.target.value)}>
                  {ESTADOS_PEDIDO.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            {tipoEntrega === 'despacho' && (
              <>
                <div className="col-12 col-md-8">
                  <div className="form-group">
                    <label htmlFor="pd-direccion">Dirección *</label>
                    <input
                      id="pd-direccion"
                      value={direccion}
                      maxLength={300}
                      onChange={(e) => setDireccion(e.target.value)}
                      className={errores.direccion ? 'input-error' : ''}
                    />
                    {errores.direccion && <p className="campo-error">{errores.direccion}</p>}
                  </div>
                </div>
                <div className="col-12 col-md-4">
                  <div className="form-group">
                    <label htmlFor="pd-comuna">Comuna</label>
                    <select id="pd-comuna" value={comuna} onChange={(e) => setComuna(e.target.value)} className={errores.comuna ? 'input-error' : ''}>
                      <option value="">Selecciona una comuna</option>
                      {COMUNAS_RM.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    {errores.comuna && <p className="campo-error">{errores.comuna}</p>}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="pd-totales">
            <span>Subtotal {formatoCLP(subtotal)}</span>
            <span>Envío {envio ? formatoCLP(envio) : 'gratis'}</span>
            <strong>Total {formatoCLP(subtotal + envio)}</strong>
          </div>

          {errorApi && <div className="alert alert-danger mb-0 mt-3">{errorApi}</div>}
        </Modal.Body>

        <Modal.Footer>
          <button type="button" className="btn btn-small" onClick={onCerrar} disabled={guardando}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={guardando}>
            {guardando ? 'Creando...' : 'Crear pedido'}
          </button>
        </Modal.Footer>
      </form>
    </Modal>
  )
}
