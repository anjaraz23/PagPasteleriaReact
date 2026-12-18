import React from 'react'
import { createContext, useContext, useEffect, useState } from 'react'

// Reemplaza a carrito.js (localStorage -> carritoCreamy)
const CLAVE = 'carritoCreamy'
const CarritoContext = createContext(null)

const leerCarrito = () => {
  try {
    return JSON.parse(localStorage.getItem(CLAVE)) || []
  } catch {
    return []
  }
}

export const formatoCLP = (n) => '$' + n.toLocaleString('es-CL')

export function CarritoProvider({ children }) {
  const [items, setItems] = useState(leerCarrito)
  const [abierto, setAbierto] = useState(false)

  useEffect(() => {
    localStorage.setItem(CLAVE, JSON.stringify(items))
  }, [items])

  // stock undefined = sin límite conocido (p. ej. datos de prueba)
  const tope = (stock) => (typeof stock === 'number' ? stock : Infinity)

  // Devuelve false si no se pudo agregar porque no queda stock
  const agregar = (producto) => {
    const existe = items.find((i) => i.nombre === producto.nombre)
    const max = tope(producto.stock ?? existe?.stock)
    if ((existe?.cantidad ?? 0) + 1 > max) return false
    setItems((prev) => {
      const ya = prev.find((i) => i.nombre === producto.nombre)
      if (ya) {
        return prev.map((i) =>
          i.nombre === producto.nombre ? { ...i, ...producto, cantidad: Math.min(i.cantidad + 1, max) } : i
        )
      }
      return [...prev, { ...producto, cantidad: 1 }]
    })
    return true
  }

  const cambiarCantidad = (nombre, delta) =>
    setItems((prev) =>
      prev
        .map((i) => (i.nombre === nombre ? { ...i, cantidad: Math.min(i.cantidad + delta, tope(i.stock)) } : i))
        .filter((i) => i.cantidad > 0)
    )

  // Ajusta el carrito al stock actual (lo llama quien tenga la lista de productos)
  const sincronizarStock = (productos) =>
    setItems((prev) => {
      let cambio = false
      const nuevos = prev
        .map((i) => {
          const p = productos.find((x) => (i.id != null ? x.id === i.id : x.nombre === i.nombre))
          if (!p || (p.stock === i.stock && p.id === i.id)) return i
          cambio = true
          return { ...i, id: p.id, stock: p.stock, cantidad: Math.min(i.cantidad, tope(p.stock)) }
        })
        .filter((i) => i.cantidad > 0)
      return cambio ? nuevos : prev
    })

  const quitar = (nombre) => setItems((prev) => prev.filter((i) => i.nombre !== nombre))
  const vaciar = () => setItems([])

  const totalItems = items.reduce((acc, i) => acc + i.cantidad, 0)
  const total = items.reduce((acc, i) => acc + i.precio * i.cantidad, 0)

  return (
    <CarritoContext.Provider
      value={{ items, totalItems, total, agregar, cambiarCantidad, sincronizarStock, quitar, vaciar, abierto, setAbierto }}
    >
      {children}
    </CarritoContext.Provider>
  )
}

export const useCarrito = () => useContext(CarritoContext)
