import { Modal } from 'react-bootstrap'
import { formatoCLP } from '../context/CarritoContext.jsx'
import { convertir, formatoMoneda, useDivisas } from '../utils/divisas.js'

export default function ProductoModal({ producto, onCerrar, onAgregar }) {
  const { divisas } = useDivisas()
  return (
    <Modal show={!!producto} onHide={onCerrar} centered size="lg">
      {producto && (
        <>
          <Modal.Header closeButton>
            <Modal.Title as="h4">{producto.nombre}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <div className="row g-3 align-items-center">
              <div className="col-md-6">
                <img
                  src={producto.imagen}
                  alt={producto.alt}
                  className="img-fluid rounded modal-img"
                />
              </div>
              <div className="col-md-6">
                <p className=" modal-letra-descripcion">{producto.descripcion}</p>
                <p className="modal-letra-detalle">{producto.detalle}</p>
                <p className="price">{formatoCLP(producto.precio)}</p>
                {divisas && (
                  <p className="precio-referencia-modal">
                    ≈ {['USD', 'EUR', 'UF'].map((m) => formatoMoneda(convertir(producto.precio, m, divisas), m)).join(' · ')}
                    <small>Valor referencial según mindicador.cl</small>
                  </p>
                )}
                <p className="stock-aviso">
                  {producto.stock === 0
                    ? 'Agotado por ahora'
                    : typeof producto.stock === 'number' && `${producto.stock} disponible${producto.stock === 1 ? '' : 's'}`}
                </p>
                <button
                  className="btn btn-primary full-width"
                  disabled={producto.stock === 0}
                  onClick={() => {
                    onCerrar()
                    onAgregar(producto)
                  }}
                >
                  {producto.stock === 0 ? 'Agotado' : 'Añadir al carrito'}
                </button>
              </div>
            </div>
          </Modal.Body>
        </>
      )}
    </Modal>
  )
}