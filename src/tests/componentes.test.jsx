import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'

// ----- Carrito: se simulan los contextos para probar solo el componente -----
const carrito = { items: [], total: 0 }
const navegar = vi.fn()
const mostrarMensaje = vi.fn()
let usuario = null

vi.mock('../context/CarritoContext.jsx', () => ({
  formatoCLP: (n) => '$' + n.toLocaleString('es-CL'),
  useCarrito: () => ({
    ...carrito,
    abierto: true,
    setAbierto: vi.fn(),
    cambiarCantidad: vi.fn(),
    sincronizarStock: vi.fn(),
    quitar: vi.fn(),
    vaciar: carrito.vaciar
  })
}))
vi.mock('../context/ProductosContext.jsx', () => ({ useProductos: () => ({ productos: [] }) }))
vi.mock('../context/SesionContext.jsx', () => ({ useSesion: () => ({ usuario }) }))
vi.mock('../context/MensajeContext.jsx', () => ({ useMensaje: () => ({ mostrarMensaje }) }))
vi.mock('react-router-dom', () => ({ useNavigate: () => navegar }))

import CarritoOffcanvas from '../components/CarritoOffcanvas.jsx'
import BlogForm from '../components/admin/BlogForm.jsx'
import ProductoForm from '../components/admin/ProductoForm.jsx'

const BROWNIE = { id: 1, nombre: 'Brownie', precio: 2490, cantidad: 2, stock: 10, imagen: '/b.jpg' }

beforeEach(() => {
  vi.clearAllMocks()
  carrito.items = []
  carrito.total = 0
  carrito.vaciar = vi.fn()
  usuario = null
})

describe('CarritoOffcanvas', () => {
  it('con el carrito vacío, "Finalizar compra" está deshabilitado', () => {
    render(<CarritoOffcanvas />)
    expect(screen.getByRole('button', { name: 'Finalizar compra' })).toBeDisabled()
    expect(screen.getByText('Total').closest('.carrito-total-row')).toHaveTextContent('$0')
  })

  it('con productos muestra el total y permite vaciar el carrito', () => {
    carrito.items = [BROWNIE]
    carrito.total = 4980
    render(<CarritoOffcanvas />)

    expect(screen.getByText('Total').closest('.carrito-total-row')).toHaveTextContent('$4.980')
    fireEvent.click(screen.getByRole('button', { name: 'Vaciar carrito' }))
    expect(carrito.vaciar).toHaveBeenCalledTimes(1)
  })

  it('sin sesión, pide iniciar sesión antes de comprar', () => {
    carrito.items = [BROWNIE]
    render(<CarritoOffcanvas />)
    fireEvent.click(screen.getByRole('button', { name: 'Finalizar compra' }))
    expect(mostrarMensaje).toHaveBeenCalledWith(expect.stringMatching(/Inicia sesión/), 'error', 'Atención', expect.any(Function))
    expect(navegar).not.toHaveBeenCalled()
  })

  it('con sesión, lleva al checkout', () => {
    carrito.items = [BROWNIE]
    usuario = { email: 'ana@gmail.com' }
    render(<CarritoOffcanvas />)
    fireEvent.click(screen.getByRole('button', { name: 'Finalizar compra' }))
    expect(navegar).toHaveBeenCalledWith('/checkout')
  })
})

describe('BlogForm (panel de administración)', () => {
  const PARRAFO = 'Diciembre es el mes más dulce del año en nuestra cocina, con tortas de temporada y frutos rojos frescos.'

  const llenar = (etiqueta, valor) => fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } })

  it('no envía el formulario vacío y muestra los errores', () => {
    const onGuardar = vi.fn()
    render(<BlogForm blog={{}} blogs={[]} onGuardar={onGuardar} onCerrar={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'Publicar artículo' }))
    expect(onGuardar).not.toHaveBeenCalled()
    expect(screen.getByText('El título debe tener entre 5 y 200 caracteres.')).toBeInTheDocument()
    expect(screen.getByText('La categoría es obligatoria.')).toBeInTheDocument()
    expect(screen.getByText('Escribe al menos 100 caracteres de contenido.')).toBeInTheDocument()
  })

  it('no permite repetir el título de otro artículo', () => {
    render(<BlogForm blog={{}} blogs={[{ id: 9, titulo: 'Macarons perfectos' }]} onGuardar={vi.fn()} onCerrar={vi.fn()} />)
    llenar('Título *', 'macarons perfectos')
    fireEvent.click(screen.getByRole('button', { name: 'Publicar artículo' }))
    expect(screen.getByText('Ya existe un artículo con ese título.')).toBeInTheDocument()
  })

  it('separa los párrafos por líneas en blanco y envía los datos limpios', async () => {
    const onGuardar = vi.fn().mockResolvedValue()
    render(<BlogForm blog={{}} blogs={[]} onGuardar={onGuardar} onCerrar={vi.fn()} />)

    llenar('Título *', '  Navidad en Creamy  ')
    llenar('Categoría *', 'Temporada')
    fireEvent.change(screen.getByPlaceholderText(/images\/blog/), { target: { value: '/images/blog/cacao.jpg' } })
    llenar('Resumen *', 'Lo que preparamos para las fiestas de fin de año.')
    llenar('Contenido *', `${PARRAFO}\n\n\n${PARRAFO}\ncon salto simple.`)

    expect(screen.getByText(/2 párrafo\(s\)/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Publicar artículo' }))

    await waitFor(() => expect(onGuardar).toHaveBeenCalledTimes(1))
    const [datos, editando] = onGuardar.mock.calls[0]
    expect(editando).toBeNull()
    expect(datos).toMatchObject({
      titulo: 'Navidad en Creamy',
      alt: 'Navidad en Creamy', // sin descripción de la foto se usa el título
      autor: 'Equipo Creamy',
      minutos: 1,
      contenido: [PARRAFO, `${PARRAFO} con salto simple.`]
    })
  })

  it('al editar carga los datos del artículo', () => {
    const blog = {
      id: 3,
      titulo: 'Kuchen del sur',
      categoria: 'Tradición',
      autor: 'Equipo Creamy',
      fecha: '2026-11-20',
      minutos: 4,
      imagen: '/images/blog/tarta_manzana.jpg',
      resumen: 'La herencia alemana en nuestra once.',
      contenido: ['Primer párrafo.', 'Segundo párrafo.']
    }
    render(<BlogForm blog={blog} blogs={[blog]} onGuardar={vi.fn()} onCerrar={vi.fn()} />)

    expect(screen.getByLabelText('Título *')).toHaveValue('Kuchen del sur')
    expect(screen.getByLabelText('Fecha *')).toHaveValue('2026-11-20')
    expect(screen.getByLabelText('Contenido *')).toHaveValue('Primer párrafo.\n\nSegundo párrafo.')
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeInTheDocument()
  })
})

describe('ProductoForm: categoría', () => {
  const productos = [
    { id: 1, nombre: 'Torta de chocolate', categoria: 'Tortas' },
    { id: 2, nombre: 'Brownie', categoria: 'Brownies' },
    { id: 3, nombre: 'Torta tres leches', categoria: 'Tortas' }
  ]

  it('muestra un desplegable con las categorías existentes, sin repetir y ordenadas', () => {
    render(<ProductoForm producto={{}} productos={productos} onGuardar={vi.fn()} onCerrar={vi.fn()} />)
    const select = screen.getByLabelText('Categoría *')
    expect(select.tagName).toBe('SELECT')
    const opciones = [...select.options].map((o) => o.textContent)
    expect(opciones).toEqual(['Elige una categoría', 'Brownies', 'Tortas', '+ Nueva categoría...'])
  })

  it('al editar, el desplegable parte con la categoría del producto', () => {
    render(<ProductoForm producto={productos[0]} productos={productos} onGuardar={vi.fn()} onCerrar={vi.fn()} />)
    expect(screen.getByLabelText('Categoría *')).toHaveValue('Tortas')
  })

  it('"Nueva categoría" cambia a un campo de texto y se puede volver a la lista', () => {
    render(<ProductoForm producto={{}} productos={productos} onGuardar={vi.fn()} onCerrar={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('Categoría *'), { target: { value: '__nueva__' } })

    const campo = screen.getByLabelText('Categoría *')
    expect(campo.tagName).toBe('INPUT')
    fireEvent.change(campo, { target: { value: 'Cupcakes' } })
    expect(campo).toHaveValue('Cupcakes')

    fireEvent.click(screen.getByRole('button', { name: 'Elegir de la lista' }))
    expect(screen.getByLabelText('Categoría *').tagName).toBe('SELECT')
  })

  it('exige elegir una categoría antes de guardar', () => {
    const onGuardar = vi.fn()
    render(<ProductoForm producto={{}} productos={productos} onGuardar={onGuardar} onCerrar={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Agregar producto' }))
    expect(screen.getByText('La categoría es obligatoria.')).toBeInTheDocument()
    expect(onGuardar).not.toHaveBeenCalled()
  })
})
