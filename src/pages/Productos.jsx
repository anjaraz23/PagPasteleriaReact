import { useState } from 'react'
import ProductCard from '../components/ProductCard.jsx'
import ProductoModal from '../components/ProductModal.jsx'
import { useCarrito } from '../context/CarritoContext.jsx'
import '../css/productos.css'
import { useProductos } from '../context/ProductosContext.jsx'
import { useMensaje } from '../context/MensajeContext.jsx'
import { MONEDAS, useDivisas, fechaDivisas } from '../utils/divisas.js'

export default function Productos() {

  const [productoSeleccionado, setProductoSeleccionado] = useState(null)
  const [categoria, setCategoria] = useState('Todos')
  const [moneda, setMoneda] = useState('CLP')
  const { divisas, error: errorDivisas } = useDivisas()
  const { productos } = useProductos()
  const categorias = ['Todos', ...new Set(productos.map((p) => p.categoria))]
  const { agregar, setAbierto } = useCarrito()
  const { mostrarMensaje } = useMensaje()

  const visibles = 
    categoria == 'Todos'
    ? productos
    : productos.filter((p) => p.categoria === categoria)

  const handleAgregar = (producto) => {
    const ok = agregar({
      id: producto.id,
      nombre: producto.nombre,
      precio: producto.precio,
      imagen: producto.imagen,
      stock: producto.stock
    })
    if (!ok) {
      mostrarMensaje(
        producto.stock === 0
          ? `"${producto.nombre}" está agotado por ahora.`
          : `Ya tienes en tu carrito todo el stock de "${producto.nombre}" (${producto.stock}).`,
        'error',
        'Sin stock'
      )
      return
    }
    setAbierto(true)
  }

  return (
    <section id="productos" className="section active">
      <div className="section-header">
        <h2>Nuestras Creaciones</h2>
        <h4>Explora nuestra selección dulce preparada hoy</h4>
      </div>
     
      <div className="filtro-contenedor">
        <label htmlFor="filtro-categoria">Filtro: </label>
          <select
          id="filtro-categoria"
          className="form-select filtro-select"
          value={categoria}
          onChange={(e) => setCategoria(e.target.value)}
          >
          {categorias.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

        <label htmlFor="filtro-moneda">Ver precios en: </label>
          <select
          id="filtro-moneda"
          className="form-select filtro-select"
          value={moneda}
          onChange={(e) => setMoneda(e.target.value)}
          disabled={!divisas}
          title={errorDivisas ? 'No pudimos obtener el valor de las monedas' : undefined}
          >
          {Object.entries(MONEDAS).map(([codigo, m]) => (
              <option key={codigo} value={codigo}>{m.etiqueta}</option>
            ))}
          </select>
      </div>
      {moneda !== 'CLP' && divisas && (
        <p className="divisas-nota">
          Precios de referencia según el valor del {fechaDivisas(divisas)} ({divisas.fuente}). El cobro se hace siempre en pesos chilenos.
          {divisas.desactualizado && ' Mostramos el último valor disponible.'}
        </p>
      )}


      <div className="products-grid">
        {visibles.map((p) => (
          <ProductCard
          key={p.id}
          producto={p} 
          onAgregar={handleAgregar} 
          onVer={setProductoSeleccionado}
          moneda={moneda}
          divisas={divisas}
          />
        ))}
      </div>


      <ProductoModal
        producto={productoSeleccionado}
        onCerrar={() => setProductoSeleccionado(null)}
        onAgregar={handleAgregar}
      />
    </section>
  )
}