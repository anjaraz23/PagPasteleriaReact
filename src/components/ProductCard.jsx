import { formatoCLP } from '../context/CarritoContext.jsx'
import { convertir, formatoMoneda } from '../utils/divisas.js'

export default function ProductCard({ producto, onAgregar, onVer, moneda = 'CLP', divisas = null }) {
  const referencia = moneda !== 'CLP' ? convertir(producto.precio, moneda, divisas) : null
  const agotado = producto.stock === 0
  const quedanPocos = !agotado && producto.stock > 0 && producto.stock <= 5
  return (
    //on click y on ver es para poder clickear la card y que se abra el modal y ver una descripcion mas detallada del producto
    <div className={`product-card ${agotado ? 'agotado' : ''}`}
    onClick={() => onVer(producto)}
    style={{ cursor: onVer ? 'pointer' : 'default' }}
    >


      {producto.tag && !agotado && <div className="product-tag">{producto.tag}</div>}
      {producto.descuento > 0 && <div className="product-tag promo">-{producto.descuento}%</div>}
      {agotado && <div className="product-tag agotado-tag">Agotado</div>}
      <img src={producto.imagen} alt={producto.alt} />
      <div className="product-details">
        <h3>{producto.nombre}</h3>
        {quedanPocos && <p className="stock-aviso">¡Quedan solo {producto.stock}!</p>}
        <div className="product-bottom">
            <span className="price">
            {producto.descuento > 0 && (
            <span className="precio-antes">{formatoCLP(producto.precioOriginal)}</span>
            )}
            {formatoCLP(producto.precio)}
            {referencia != null && <span className="precio-referencia">≈ {formatoMoneda(referencia, moneda)}</span>}
            </span>
            <button
            className="btn btn-small btn-agregar"
            disabled={agotado}
            onClick={(e) =>{ e.stopPropagation(); 
            onAgregar(producto)}}
            >
            {agotado ? 'Agotado' : 'Añadir'}
          </button>
        </div>
      </div>
    </div>
  )
}
