import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { diasParaEntrega, fechaEntrega, numeroEncargo, resumenEncargo, sanitizarHtml } from '../utils/encargos.js'

// ----- Servicios y sesión simulados -----
const servicio = vi.hoisted(() => ({
  obtenerEncargos: vi.fn(),
  obtenerEncargosDe: vi.fn(),
  obtenerPedidosDe: vi.fn(),
  obtenerPedidos: vi.fn(),
  actualizarEncargo: vi.fn(),
  eliminarEncargo: vi.fn()
}))
const sesion = vi.hoisted(() => ({ usuario: null }))

vi.mock('../services/creamyServices.js', () => ({
  compraService: servicio,
  usuarioService: { obtenerTodos: vi.fn().mockResolvedValue([]) }
}))
vi.mock('../context/SesionContext.jsx', () => ({ useSesion: () => ({ usuario: sesion.usuario }) }))
vi.mock('../context/ProductosContext.jsx', () => ({ useProductos: () => ({ productos: [] }) }))
vi.mock('../context/CarritoContext.jsx', () => ({ formatoCLP: (n) => '$' + n.toLocaleString('es-CL') }))

import AdminEncargos from '../components/admin/AdminEncargos.jsx'
import AdminOrdenes from '../components/admin/AdminOrdenes.jsx'
import MisCompras from '../pages/MisCompras.jsx'

const ENCARGO = {
  id: 7,
  correo: 'ana@correo.cl',
  nombre: 'Ana Pérez',
  contacto: '+56 9 1234 5678',
  torta: 'Torta de chocolate',
  pisos: 2,
  personas: 20,
  sabor: 'Chocolate',
  quitar: 'Nueces',
  fechaEntrega: '2099-05-10',
  diseno: '<p>Con <strong>flores</strong></p><img src=x onerror="alert(1)"><script>alert(2)</script>',
  foto: '',
  estado: 'Pendiente',
  creado: '2026-12-01T10:00:00'
}
const OTRO = { ...ENCARGO, id: 8, nombre: 'Luis Soto', torta: 'Tres leches', estado: 'Entregado', diseno: '' }

beforeEach(() => {
  vi.clearAllMocks()
  sesion.usuario = null
  servicio.obtenerEncargos.mockResolvedValue([ENCARGO, OTRO])
  servicio.obtenerPedidos.mockResolvedValue([])
  servicio.actualizarEncargo.mockResolvedValue({})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('utilidades de encargos', () => {
  it('arma el número y el resumen del encargo', () => {
    expect(numeroEncargo({ id: 7 })).toBe('ENC-0007')
    expect(resumenEncargo(ENCARGO)).toBe('2 pisos · 20 personas · Chocolate')
    expect(resumenEncargo({ pisos: 1, personas: 8, sabor: 'Vainilla' })).toBe('1 piso · 8 personas · Vainilla')
  })

  it('lee la fecha de entrega como fecha local y calcula los días que faltan', () => {
    expect(fechaEntrega('2026-12-24')).toContain('24 de diciembre de 2026')
    expect(fechaEntrega(null)).toBe('—')
    const hoy = new Date(2026, 11, 18, 22, 30)
    expect(diasParaEntrega('2026-12-18', hoy)).toBe(0)
    expect(diasParaEntrega('2026-12-21', hoy)).toBe(3)
    expect(diasParaEntrega('2026-12-17', hoy)).toBe(-1)
  })

  it('deja solo el formato del editor y quita scripts y atributos', () => {
    const limpio = sanitizarHtml(ENCARGO.diseno + '<ul><li style="color:red" onclick="x()">Rosa</li></ul><a href="javascript:x()">link</a>')
    expect(limpio).toContain('<strong>flores</strong>')
    expect(limpio).toContain('<ul><li>Rosa</li></ul>')
    expect(limpio).toContain('link')
    expect(limpio).not.toMatch(/script|onerror|onclick|<img|<a|javascript|style=/)
    expect(sanitizarHtml('')).toBe('')
  })
})

describe('AdminEncargos (panel de administración)', () => {
  it('lista los encargos y los filtra por estado', async () => {
    render(<AdminEncargos />)
    expect(await screen.findByText('ENC-0007')).toBeInTheDocument()
    expect(screen.getByText('2 encargos · 1 por completar')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^Entregado/ }))
    expect(screen.queryByText('ENC-0007')).not.toBeInTheDocument()
    expect(screen.getByText('ENC-0008')).toBeInTheDocument()
  })

  it('cambia el estado y lo revierte si el servidor falla', async () => {
    render(<AdminEncargos />)
    const select = await screen.findByLabelText('Estado del encargo ENC-0007')

    fireEvent.change(select, { target: { value: 'Confirmado' } })
    await waitFor(() => expect(servicio.actualizarEncargo).toHaveBeenCalledWith(7, { estado: 'Confirmado' }))
    expect(await screen.findByText('Encargo ENC-0007 ahora está "Confirmado".')).toBeInTheDocument()

    servicio.actualizarEncargo.mockRejectedValueOnce(new Error('Sin conexión'))
    fireEvent.change(select, { target: { value: 'Cancelado' } })
    expect(await screen.findByText('Sin conexión')).toBeInTheDocument()
    expect(select).toHaveValue('Confirmado')
  })

  it('muestra el detalle con el diseño sin código peligroso', async () => {
    const { container } = render(<AdminEncargos />)
    await screen.findByText('ENC-0007')
    fireEvent.click(screen.getAllByRole('button', { name: 'Detalle' })[0])

    const diseno = container.querySelector('.encargo-diseno')
    expect(diseno.innerHTML).toContain('<strong>flores</strong>')
    expect(diseno.querySelector('img, script')).toBeNull()
    expect(screen.getByText('Nueces')).toBeInTheDocument()
  })

  it('elimina un encargo después de confirmar', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    servicio.eliminarEncargo.mockResolvedValue(null)
    render(<AdminEncargos />)
    await screen.findByText('ENC-0007')

    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0])
    await waitFor(() => expect(servicio.eliminarEncargo).toHaveBeenCalledWith(7))
    expect(screen.queryByText('ENC-0007')).not.toBeInTheDocument()
  })
})

describe('AdminOrdenes', () => {
  it('cambia entre compras y encargos', async () => {
    render(
      <MemoryRouter initialEntries={['/admin?tab=pedidos']}>
        <AdminOrdenes />
      </MemoryRouter>
    )
    expect(await screen.findByRole('heading', { name: 'Pedidos' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Encargos de tortas' }))
    expect(await screen.findByRole('heading', { name: 'Encargos' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Encargos de tortas' })).toHaveAttribute('aria-selected', 'true')
  })
})

describe('MisCompras', () => {
  const verMisCompras = () =>
    render(
      <MemoryRouter>
        <MisCompras />
      </MemoryRouter>
    )

  it('muestra los encargos del usuario junto a sus compras', async () => {
    sesion.usuario = { email: 'Ana@Correo.cl' }
    servicio.obtenerEncargosDe.mockResolvedValue([ENCARGO])
    servicio.obtenerPedidosDe.mockResolvedValue([
      { id: 1, numero: 'CRM-ABC123', items: [], total: 4980, tipoEntrega: 'retiro', metodoPago: 'tarjeta' }
    ])
    verMisCompras()

    const encargo = (await screen.findByText('Encargo #ENC-0007')).closest('article')
    expect(within(encargo).getByText('Torta de chocolate')).toBeInTheDocument()
    expect(within(encargo).getByText('Pendiente')).toBeInTheDocument()
    expect(within(encargo).getByText(/Te contactaremos/)).toBeInTheDocument()
    expect(screen.getByText('Pedido #CRM-ABC123')).toBeInTheDocument()
    expect(servicio.obtenerEncargosDe).toHaveBeenCalledWith('ana@correo.cl')
  })

  it('si fallan los encargos igual muestra las compras', async () => {
    sesion.usuario = { email: 'ana@correo.cl' }
    servicio.obtenerEncargosDe.mockRejectedValue(new Error('caído'))
    servicio.obtenerPedidosDe.mockResolvedValue([
      { id: 1, numero: 'CRM-ABC123', items: [], total: 4980, tipoEntrega: 'retiro', metodoPago: 'tarjeta' }
    ])
    verMisCompras()

    expect(await screen.findByText('Pedido #CRM-ABC123')).toBeInTheDocument()
    expect(screen.queryByText('Encargos de tortas')).not.toBeInTheDocument()
  })

  it('sin compras ni encargos invita a comprar o encargar', async () => {
    sesion.usuario = { email: 'ana@correo.cl' }
    servicio.obtenerEncargosDe.mockResolvedValue([])
    servicio.obtenerPedidosDe.mockResolvedValue([])
    verMisCompras()

    expect(await screen.findByText('Aún no has realizado compras ni encargos.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Encargar una torta' })).toHaveAttribute('href', '/reservas')
  })
})
