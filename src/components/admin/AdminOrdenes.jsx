import { useSearchParams } from 'react-router-dom'
import AdminPedidos from './AdminPedidos.jsx'
import AdminEncargos from './AdminEncargos.jsx'

const VISTAS = [
  { id: 'compras', label: 'Compras de productos', Componente: AdminPedidos },
  { id: 'encargos', label: 'Encargos de tortas', Componente: AdminEncargos }
]

// "Administrar pedidos" reúne las dos clases de órdenes: compras del carrito y encargos de tortas
export default function AdminOrdenes() {
  const [params, setParams] = useSearchParams()
  const activa = VISTAS.find((v) => v.id === params.get('vista')) || VISTAS[0]
  const { Componente } = activa

  return (
    <>
      <div className="admin-vistas" role="tablist" aria-label="Tipo de pedido">
        {VISTAS.map((v) => (
          <button
            key={v.id}
            type="button"
            role="tab"
            aria-selected={v.id === activa.id}
            className={`admin-vista ${v.id === activa.id ? 'activa' : ''}`}
            onClick={() => setParams({ tab: 'pedidos', vista: v.id })}
          >
            {v.label}
          </button>
        ))}
      </div>
      <Componente key={activa.id} />
    </>
  )
}
