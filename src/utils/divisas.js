import { useEffect, useState } from 'react'
import { productoService } from '../services/creamyServices.js'

// Monedas que se pueden elegir para ver los precios de referencia
export const MONEDAS = {
  CLP: { etiqueta: 'Pesos (CLP)' },
  USD: { etiqueta: 'Dólares (USD)', clave: 'dolar' },
  EUR: { etiqueta: 'Euros (EUR)', clave: 'euro' },
  UF: { etiqueta: 'UF', clave: 'uf' }
}

// Se pide una sola vez por carga de página y se comparte entre componentes
let pendiente = null

const pedirDivisas = () => {
  if (!pendiente) {
    pendiente = productoService.divisas().catch((err) => {
      pendiente = null // permite reintentar en la próxima visita
      throw err
    })
  }
  return pendiente
}

export function useDivisas() {
  const [estado, setEstado] = useState({ divisas: null, error: false })

  useEffect(() => {
    let activo = true
    pedirDivisas()
      .then((divisas) => activo && setEstado({ divisas, error: false }))
      .catch(() => activo && setEstado({ divisas: null, error: true }))
    return () => {
      activo = false
    }
  }, [])

  return estado
}

// Convierte un precio en CLP a la moneda pedida; null si no hay datos
export function convertir(precioClp, moneda, divisas) {
  if (moneda === 'CLP') return precioClp
  const clave = MONEDAS[moneda]?.clave
  const valor = divisas?.[clave]
  if (!valor) return null
  return precioClp / valor
}

export function formatoMoneda(monto, moneda) {
  if (monto == null) return ''
  switch (moneda) {
    case 'USD':
      return 'US$ ' + monto.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    case 'EUR':
      return '€ ' + monto.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    case 'UF':
      return monto.toLocaleString('es-CL', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) + ' UF'
    default:
      return '$' + Math.round(monto).toLocaleString('es-CL')
  }
}

export const fechaDivisas = (divisas) =>
  divisas?.fecha
    ? new Date(divisas.fecha).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    : ''
