import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'

// El contexto ahora trae el catálogo desde la API: se simula el servicio para no depender del backend
vi.mock('../services/creamyServices.js', () => ({
  productoService: {
    obtenerTodos: vi.fn(),
    actualizar: vi.fn(),
    crear: vi.fn(),
    eliminar: vi.fn(),
    restablecer: vi.fn()
  }
}))

import { productoService } from '../services/creamyServices.js'
import { ProductosProvider, useProductos } from '../context/ProductosContext.jsx'

const CATALOGO = [
  { id: 1, nombre: 'Torta', precio: 10000, precioOriginal: 10000, descuento: 0 },
  { id: 2, nombre: 'Brownie', precio: 1700, precioOriginal: 2000, descuento: 15 },
  { id: 3, nombre: 'Café', precio: 1500 } // sin precioOriginal ni descuento
]

const montar = async () => {
  const hook = renderHook(() => useProductos(), { wrapper: ProductosProvider })
  await waitFor(() => expect(hook.result.current.cargando).toBe(false))
  return hook
}

beforeEach(() => {
  vi.clearAllMocks()
  productoService.obtenerTodos.mockResolvedValue(CATALOGO)
})

describe('ProductosProvider', () => {
  it('carga el catálogo desde la API al montarse', async () => {
    const { result } = await montar()
    expect(productoService.obtenerTodos).toHaveBeenCalledTimes(1)
    expect(result.current.productos).toHaveLength(3)
  })

  it('calcula el precio final a partir del precio original y el descuento', async () => {
    const { result } = await montar()
    expect(result.current.productos[0]).toMatchObject({ precioOriginal: 10000, descuento: 0, precio: 10000 })
    expect(result.current.productos[1]).toMatchObject({ precioOriginal: 2000, descuento: 15, precio: 1700 })
  })

  it('si un producto no trae precioOriginal ni descuento, usa su precio sin descuento', async () => {
    const { result } = await montar()
    expect(result.current.productos[2]).toMatchObject({ precioOriginal: 1500, descuento: 0, precio: 1500 })
  })

  it('si la API falla, queda una lista vacía y deja de cargar', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    productoService.obtenerTodos.mockRejectedValue(new Error('sin conexión'))
    const { result } = await montar()
    expect(result.current.productos).toEqual([])
  })

  it('actualizar envía los cambios a la API y vuelve a cargar el catálogo', async () => {
    const { result } = await montar()
    await act(() => result.current.actualizar(1, { descuento: 20 }))
    expect(productoService.actualizar).toHaveBeenCalledWith(1, { descuento: 20 })
    expect(productoService.obtenerTodos).toHaveBeenCalledTimes(2)
  })

  it('actualizarVarios actualiza cada producto indicado', async () => {
    const { result } = await montar()
    await act(() => result.current.actualizarVarios([1, 2], { descuento: 50 }))
    expect(productoService.actualizar).toHaveBeenCalledTimes(2)
    expect(productoService.actualizar).toHaveBeenCalledWith(2, { descuento: 50 })
  })

  it('agregarProducto usa el nombre como texto alternativo si no se indica uno', async () => {
    const { result } = await montar()
    await act(() => result.current.agregarProducto({ nombre: 'Kuchen', precio: 3000 }))
    expect(productoService.crear).toHaveBeenCalledWith({ tag: null, nombre: 'Kuchen', precio: 3000, alt: 'Kuchen' })
  })

  it('eliminarProducto y restablecer llaman al servicio correspondiente', async () => {
    const { result } = await montar()
    await act(() => result.current.eliminarProducto(3))
    await act(() => result.current.restablecer())
    expect(productoService.eliminar).toHaveBeenCalledWith(3)
    expect(productoService.restablecer).toHaveBeenCalledTimes(1)
  })
})
