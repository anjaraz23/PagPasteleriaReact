import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useSesion } from '../context/SesionContext.jsx'
import { formatoCLP } from '../context/CarritoContext.jsx'
import { compraService } from '../services/creamyServices.js'
import { describirEntrega, describirPago, entregaDe, pagoDe } from '../utils/pago.js'
import { fechaEntrega, numeroEncargo, resumenEncargo } from '../utils/encargos.js'
import '../css/miscompras.css'

export default function MisCompras() {
  const { usuario } = useSesion()
  const [pedidos, setPedidos] = useState([])
  const [encargos, setEncargos] = useState([])
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    if (!usuario) return
    const correo = (usuario.email || usuario.correo || '').toLowerCase()
    const comoLista = (r) => (r.status === 'fulfilled' && Array.isArray(r.value) ? r.value : [])

    // Si una de las dos listas falla, igual se muestra la otra
    Promise.allSettled([compraService.obtenerPedidosDe(correo), compraService.obtenerEncargosDe(correo)])
      .then(([rPedidos, rEncargos]) => {
        setPedidos(comoLista(rPedidos))
        setEncargos(comoLista(rEncargos))
        for (const r of [rPedidos, rEncargos]) {
          if (r.status === 'rejected') console.error('Error cargando compras:', r.reason)
        }
      })
      .finally(() => setCargando(false))
  }, [usuario])

  if (!usuario) return <Navigate to="/login" replace />

  return (
    <section className="section active">
      <div className="section-header">
        <h2>Mis compras</h2>
        <p>El historial de tus pedidos y encargos en Creamy</p>
      </div>

      {cargando ? (
        <div className="compras-vacio"><p>Cargando tus compras...</p></div>
      ) : pedidos.length === 0 && encargos.length === 0 ? (
        <div className="compras-vacio">
          <p>Aún no has realizado compras ni encargos.</p>
          <div className="compras-vacio-acciones">
            <Link to="/productos" className="btn btn-primary">Ver productos</Link>
            <Link to="/reservas" className="btn">Encargar una torta</Link>
          </div>
        </div>
      ) : (
        <div className="compras-lista">
          {encargos.length > 0 && (
            <>
              <h3 className="compras-seccion">Encargos de tortas</h3>
              {encargos.map((e) => (
                <article className="pedido-card encargo-card" key={`enc-${e.id}`}>
                  <header className="pedido-cabecera">
                    <strong>Encargo #{numeroEncargo(e)}</strong>
                    <span>
                      {e.creado
                        ? new Date(e.creado).toLocaleString('es-CL', { dateStyle: 'long', timeStyle: 'short' })
                        : ''}
                    </span>
                  </header>

                  <div className="pedido-item">
                    <div className="pedido-item-info">
                      <h4>{e.torta}</h4>
                      <p>{resumenEncargo(e)}{e.quitar ? ` · Sin ${e.quitar}` : ''}</p>
                    </div>
                  </div>

                  <p className="pedido-detalle">
                    Entrega el {fechaEntrega(e.fechaEntrega)}
                    <span className="pedido-estado"> · Estado: <strong>{e.estado || 'Pendiente'}</strong></span>
                  </p>

                  {(e.estado || 'Pendiente') === 'Pendiente' && (
                    <p className="encargo-nota">
                      Te contactaremos a {e.contacto} para confirmar el diseño y el precio.
                    </p>
                  )}
                </article>
              ))}
            </>
          )}

          {pedidos.length > 0 && encargos.length > 0 && <h3 className="compras-seccion">Compras de productos</h3>}
          {pedidos.map((p) => (
            <article className="pedido-card" key={p.id}>
              <header className="pedido-cabecera">
                <strong>Pedido #{p.numero || p.id}</strong>
                <span>
                  {p.fecha
                    ? new Date(p.fecha).toLocaleString('es-CL', { dateStyle: 'long', timeStyle: 'short' })
                    : ''}
                </span>
              </header>

              {(p.items || []).map((i, idx) => (
                <div className="pedido-item" key={i.nombre || idx}>
                  {i.imagen && <img src={i.imagen} alt={i.nombre} />}
                  <div className="pedido-item-info">
                    <h4>{i.nombre}</h4>
                    <p>{i.cantidad} × {formatoCLP(i.precio)}</p>
                  </div>
                  <span className="pedido-subtotal">{formatoCLP(i.precio * i.cantidad)}</span>
                </div>
              ))}

              <p className="pedido-detalle">
                {describirEntrega(entregaDe(p))}. {describirPago(pagoDe(p))}
                {p.estado && <span className="pedido-estado"> · Estado: <strong>{p.estado}</strong></span>}
              </p>

              <footer className="pedido-total">
                <span>Total</span>
                <strong>{formatoCLP(p.total)}</strong>
              </footer>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}