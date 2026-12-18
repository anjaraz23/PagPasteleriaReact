import { useState } from 'react'
import { useProductos } from '../../context/ProductosContext.jsx'
import { formatoCLP } from '../../context/CarritoContext.jsx'
import { productoService } from '../../services/creamyServices.js'
import ProductoForm from './ProductoForm.jsx'
import Aviso from './Aviso.jsx'

export default function AdminProductos() {
  const { productos, cargando, cargarProductos, actualizarVarios, restablecer } = useProductos()
  const [busqueda, setBusqueda] = useState('')
  const [seleccion, setSeleccion] = useState([])
  const [porcentaje, setPorcentaje] = useState(10)
  // null = cerrado, {} = nuevo, producto = editar
  const [formulario, setFormulario] = useState(null)
  const [aviso, setAviso] = useState(null)

  const texto = busqueda.trim().toLowerCase()
  const visibles = productos.filter(
    (p) =>
      p.nombre.toLowerCase().includes(texto) ||
      (p.categoria || '').toLowerCase().includes(texto) ||
      (p.tag || '').toLowerCase().includes(texto)
  )
  const todosMarcados = visibles.length > 0 && visibles.every((p) => seleccion.includes(p.id))
  const enPromo = productos.filter((p) => p.descuento > 0).length
  const agotados = productos.filter((p) => (p.stock ?? 0) === 0).length

  const ejecutar = async (accion, exito) => {
    try {
      await accion()
      setAviso({ tipo: 'ok', texto: exito })
    } catch (err) {
      setAviso({ tipo: 'error', texto: err.message || 'Ocurrió un error.' })
    }
  }

  const alternar = (id) =>
    setSeleccion((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  const alternarTodos = () =>
    setSeleccion(
      todosMarcados
        ? seleccion.filter((id) => !visibles.some((p) => p.id === id))
        : [...new Set([...seleccion, ...visibles.map((p) => p.id)])]
    )

  const guardar = async (datos, editando) => {
    if (editando) {
      await productoService.actualizar(editando.id, datos)
      setAviso({ tipo: 'ok', texto: `"${datos.nombre}" se actualizó.` })
    } else {
      await productoService.crear(datos)
      setAviso({ tipo: 'ok', texto: `"${datos.nombre}" se agregó al catálogo.` })
    }
    await cargarProductos()
    setFormulario(null)
  }

  const borrar = (p) => {
    if (!window.confirm(`¿Eliminar "${p.nombre}" del catálogo? Esta acción no se puede deshacer.`)) return
    ejecutar(async () => {
      await productoService.eliminar(p.id)
      setSeleccion((s) => s.filter((x) => x !== p.id))
      await cargarProductos()
    }, `"${p.nombre}" se eliminó.`)
  }

  const aplicarPromocion = () => {
    const n = parseInt(porcentaje, 10)
    if (Number.isNaN(n) || n < 1 || n > 90) {
      setAviso({ tipo: 'error', texto: 'Ingresa un descuento entre 1 y 90.' })
      return
    }
    ejecutar(() => actualizarVarios(seleccion, { descuento: n }), `Descuento de ${n}% aplicado a ${seleccion.length} producto(s).`)
  }

  const quitarPromocion = () =>
    ejecutar(() => actualizarVarios(seleccion, { descuento: 0 }), 'Descuento quitado de los productos seleccionados.')

  const volverOriginal = () => {
    if (!window.confirm('¿Quitar el descuento de todos los productos?')) return
    ejecutar(async () => {
      await restablecer()
      setSeleccion([])
    }, 'Se quitaron todas las promociones.')
  }

  const descargarExcel = async () => {
    const XLSX = await import('xlsx')
    const filas = productos.map((p) => ({
      ID: p.id,
      Producto: p.nombre,
      Categoría: p.categoria,
      Etiqueta: p.tag || '',
      'Precio base': p.precioOriginal,
      'Descuento (%)': p.descuento,
      'Precio final': p.precio,
      Stock: p.stock ?? 0
    }))
    const hoja = XLSX.utils.json_to_sheet(filas)
    hoja['!cols'] = [{ wch: 6 }, { wch: 38 }, { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 12 }, { wch: 8 }]
    const libro = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(libro, hoja, 'Productos')
    XLSX.writeFile(libro, `productos-creamy-${new Date().toLocaleDateString('en-CA')}.xlsx`)
  }

  return (
    <section>
      <div className="admin-barra">
        <div>
          <h1 className="admin-titulo">Productos</h1>
          <p className="admin-subtitulo">
            {productos.length} productos · {enPromo} con descuento · {agotados} agotado(s)
          </p>
        </div>
        <div className="admin-acciones">
          <button type="button" className="btn btn-small" onClick={descargarExcel}>Descargar Excel</button>
          <button type="button" className="btn btn-small btn-peligro" onClick={volverOriginal}>Quitar todos los descuentos</button>
          <button type="button" className="btn btn-primary btn-compacto" onClick={() => setFormulario({})}>
            + Nuevo producto
          </button>
        </div>
      </div>

      <Aviso aviso={aviso} onCerrar={() => setAviso(null)} />

      <div className="admin-filtros">
        <input
          type="search"
          className="input-admin buscar"
          placeholder="Buscar por nombre, categoría o etiqueta..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        {seleccion.length > 0 && (
          <div className="admin-promo">
            <strong>{seleccion.length} seleccionado(s):</strong>
            <input
              type="number"
              min="1"
              max="90"
              className="input-admin corto"
              value={porcentaje}
              onChange={(e) => setPorcentaje(e.target.value)}
              aria-label="Porcentaje de descuento"
            />
            <span>%</span>
            <button type="button" className="btn btn-small" onClick={aplicarPromocion}>Aplicar descuento</button>
            <button type="button" className="btn btn-small" onClick={quitarPromocion}>Quitar descuento</button>
          </div>
        )}
      </div>

      <div className="tabla-scroll">
        <table className="tabla-admin">
          <thead>
            <tr>
              <th>
                <input type="checkbox" checked={todosMarcados} onChange={alternarTodos} aria-label="Seleccionar todos" />
              </th>
              <th>Foto</th>
              <th>Producto</th>
              <th>Etiqueta</th>
              <th>Precio base</th>
              <th>Desc.</th>
              <th>Precio final</th>
              <th>Stock</th>
              <th className="text-end">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {cargando && productos.length === 0 && (
              <tr><td colSpan="9" className="tabla-vacia">Cargando productos...</td></tr>
            )}
            {!cargando && visibles.length === 0 && (
              <tr><td colSpan="9" className="tabla-vacia">No hay productos que coincidan.</td></tr>
            )}
            {visibles.map((p) => (
              <tr key={p.id} className={p.descuento > 0 ? 'en-promo' : ''}>
                <td>
                  <input type="checkbox" checked={seleccion.includes(p.id)} onChange={() => alternar(p.id)} aria-label={`Seleccionar ${p.nombre}`} />
                </td>
                <td>
                  <img className="admin-miniatura" src={p.imagen} alt={p.alt || p.nombre} />
                </td>
                <td className="celda-texto">
                  <strong>{p.nombre}</strong>
                  <small>{p.categoria}</small>
                </td>
                <td>{p.tag ? <span className={`etiqueta etiqueta-${p.tag.toLowerCase()}`}>{p.tag}</span> : <span className="text-muted">—</span>}</td>
                <td>{formatoCLP(p.precioOriginal)}</td>
                <td>{p.descuento > 0 ? `${p.descuento}%` : '—'}</td>
                <td>
                  {p.descuento > 0 && <span className="precio-tachado">{formatoCLP(p.precioOriginal)}</span>}
                  <strong>{formatoCLP(p.precio)}</strong>
                </td>
                <td><StockCelda producto={p} onGuardar={(stock) => ejecutar(() => actualizarVarios([p.id], { stock }), `Stock de "${p.nombre}" actualizado a ${stock}.`)} /></td>
                <td className="text-end">
                  <div className="acciones-fila">
                    <button type="button" className="btn btn-small" onClick={() => setFormulario(p)}>Editar</button>
                    <button type="button" className="btn btn-small btn-peligro" onClick={() => borrar(p)}>Eliminar</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {formulario && (
        <ProductoForm
          producto={formulario}
          productos={productos}
          onGuardar={guardar}
          onCerrar={() => setFormulario(null)}
        />
      )}
    </section>
  )
}

// Stock editable directo en la tabla: se guarda al salir del campo o con Enter
function StockCelda({ producto, onGuardar }) {
  const actual = producto.stock ?? 0
  const [valor, setValor] = useState(String(actual))
  const [previo, setPrevio] = useState(actual)
  if (previo !== actual) {
    setPrevio(actual)
    setValor(String(actual))
  }

  const guardar = () => {
    const n = Number(valor)
    if (valor === '' || !Number.isInteger(n) || n < 0 || n > 100000) {
      setValor(String(actual))
      return
    }
    if (n !== actual) onGuardar(n)
  }

  const nivel = actual === 0 ? 'agotado' : actual <= 5 ? 'bajo' : 'ok'
  return (
    <input
      type="number"
      min="0"
      className={`input-admin stock-input stock-${nivel}`}
      value={valor}
      onChange={(e) => setValor(e.target.value)}
      onBlur={guardar}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      aria-label={`Stock de ${producto.nombre}`}
      title={nivel === 'agotado' ? 'Agotado' : nivel === 'bajo' ? 'Stock bajo' : 'Stock'}
    />
  )
}
