import { describe, it, expect } from 'vitest'
import { convertir, formatoMoneda, fechaDivisas } from '../utils/divisas.js'
import { filtrarBlogs, formatoFecha } from '../utils/blogs.js'
import { esFijo, rangoPersonas, aplicarSabor } from '../data/personalizacion.js'

// Valores de ejemplo como los que entrega /productos/divisas (API externa mindicador.cl)
const DIVISAS = { dolar: 1000, euro: 1100, uf: 40000, fecha: '2026-12-18T03:00:00.000Z' }

describe('divisas', () => {
  it('convierte pesos a dólar, euro y UF', () => {
    expect(convertir(5000, 'USD', DIVISAS)).toBe(5)
    expect(convertir(11000, 'EUR', DIVISAS)).toBe(10)
    expect(convertir(40000, 'UF', DIVISAS)).toBe(1)
  })

  it('en pesos devuelve el mismo precio y sin datos devuelve null', () => {
    expect(convertir(3490, 'CLP', null)).toBe(3490)
    expect(convertir(3490, 'USD', null)).toBeNull()
  })

  it('formatea cada moneda con sus decimales', () => {
    expect(formatoMoneda(3.5, 'USD')).toBe('US$ 3,50')
    expect(formatoMoneda(3.5, 'EUR')).toBe('€ 3,50')
    expect(formatoMoneda(0.08725, 'UF')).toBe('0,087 UF')
    expect(formatoMoneda(3490.4, 'CLP')).toBe('$3.490')
    expect(formatoMoneda(null, 'USD')).toBe('')
  })

  it('muestra la fecha del valor en español', () => {
    expect(fechaDivisas(DIVISAS)).toBe('18 de diciembre de 2026')
    expect(fechaDivisas(null)).toBe('')
  })
})

describe('blogs', () => {
  const blogs = [
    { titulo: 'Café y pastel', resumen: 'Combinaciones', categoria: 'Café', fecha: '2026-09-28' },
    { titulo: 'Macarons', resumen: 'El arte del merengue', categoria: 'Técnicas', fecha: '2026-12-12' },
    { titulo: 'Postres chilenos', resumen: 'Mil hojas y chilenitos', categoria: 'Tradición', fecha: '2026-07-14' }
  ]

  it('ordena del más reciente al más antiguo', () => {
    expect(filtrarBlogs(blogs).map((b) => b.titulo)).toEqual(['Macarons', 'Café y pastel', 'Postres chilenos'])
  })

  it('busca en título y resumen sin importar tildes ni mayúsculas', () => {
    expect(filtrarBlogs(blogs, { texto: 'CAFE' })).toHaveLength(1)
    expect(filtrarBlogs(blogs, { texto: 'chilenitos' })[0].titulo).toBe('Postres chilenos')
  })

  it('filtra por categoría', () => {
    expect(filtrarBlogs(blogs, { categoria: 'Técnicas' }).map((b) => b.titulo)).toEqual(['Macarons'])
  })

  it('formatea la fecha sin desfase de zona horaria', () => {
    expect(formatoFecha('2026-12-01')).toBe('1 de diciembre de 2026')
  })
})

describe('personalización de tortas (encargos)', () => {
  it('los ingredientes base y los propios de cada torta no se pueden quitar', () => {
    expect(esFijo('Harina de trigo', 1)).toBe(true)
    expect(esFijo('Cacao en polvo', 2)).toBe(true)
    expect(esFijo('Frutillas', 1)).toBe(false)
  })

  it('los ingredientes que agrega el sabor elegido también quedan fijos', () => {
    const sabor = { reemplaza: { Frutillas: 'Frambuesas' }, agrega: ['Arándanos'] }
    expect(esFijo('Frambuesas', 1, sabor)).toBe(true)
    expect(esFijo('Arándanos', 1, sabor)).toBe(true)
  })

  it('aplica el sabor reemplazando y agregando ingredientes sin duplicar', () => {
    const sabor = { reemplaza: { Frutillas: 'Frambuesas' }, agrega: ['Frambuesas', 'Arándanos'] }
    expect(aplicarSabor(['Harina', 'Frutillas'], sabor)).toEqual(['Harina', 'Frambuesas', 'Arándanos'])
    expect(aplicarSabor(['Harina'], null)).toEqual(['Harina'])
  })

  it('calcula cuántas personas rinde cada número de pisos', () => {
    expect(rangoPersonas(1)).toEqual({ min: 4, max: 15 })
    expect(rangoPersonas(2)).toEqual({ min: 16, max: 30 })
    expect(rangoPersonas(3)).toEqual({ min: 31, max: 45 })
  })
})
