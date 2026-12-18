import { describe, it, expect } from 'vitest'
import {
  formatearTarjeta,
  formatearVencimiento,
  validarNumeroTarjeta,
  validarVencimiento,
  validarCvv,
  validarTitular,
  tarjetaRechazada,
  validarCheckout,
  describirEntrega,
  describirPago,
  entregaDe,
  pagoDe
} from '../utils/pago.js'
import { COMUNAS_RM, esComunaValida } from '../data/comunas.js'

const HOY = new Date(2026, 11, 18) // 18 de diciembre de 2026

describe('formato de la tarjeta', () => {
  it('agrupa el número de a 4 dígitos e ignora lo que no es número', () => {
    expect(formatearTarjeta('4111-1111 1111x1111')).toBe('4111 1111 1111 1111')
  })

  it('agrega la barra al vencimiento después del mes', () => {
    expect(formatearVencimiento('1230')).toBe('12/30')
    expect(formatearVencimiento('1')).toBe('1')
  })
})

describe('validaciones de la tarjeta', () => {
  it('valida el número con el algoritmo de Luhn', () => {
    expect(validarNumeroTarjeta('4111 1111 1111 1111')).toBe(true)
    expect(validarNumeroTarjeta('4111 1111 1111 1112')).toBe(false)
    expect(validarNumeroTarjeta('4111')).toBe(false)
  })

  it('acepta el mes actual y rechaza tarjetas vencidas o a más de 20 años', () => {
    expect(validarVencimiento('12/26', HOY)).toBe(true)
    expect(validarVencimiento('11/26', HOY)).toBe(false)
    expect(validarVencimiento('01/47', HOY)).toBe(false)
    expect(validarVencimiento('13/27', HOY)).toBe(false)
  })

  it('valida CVV de 3 dígitos y nombre del titular solo con letras', () => {
    expect(validarCvv('123')).toBe(true)
    expect(validarCvv('12a')).toBe(false)
    expect(validarTitular('María José Núñez')).toBe(true)
    expect(validarTitular('Ana 123')).toBe(false)
  })

  it('simula el rechazo del banco para tarjetas terminadas en 0002', () => {
    expect(tarjetaRechazada('4000 0000 0000 0002')).toBe(true)
    expect(tarjetaRechazada('4111 1111 1111 1111')).toBe(false)
  })
})

describe('comunas de despacho', () => {
  it('lista las 52 comunas de la Región Metropolitana ordenadas', () => {
    expect(COMUNAS_RM).toHaveLength(52)
    expect([...COMUNAS_RM].sort((a, b) => a.localeCompare(b, 'es'))).toEqual(COMUNAS_RM)
  })

  it('reconoce comunas de la RM y rechaza las de otras regiones', () => {
    expect(esComunaValida('Ñuñoa')).toBe(true)
    expect(esComunaValida('Valparaíso')).toBe(false)
  })
})

describe('validarCheckout', () => {
  const tarjeta = { titular: 'Ana Pérez', numero: '4111 1111 1111 1111', vencimiento: '12/28', cvv: '123' }
  const base = { entrega: 'despacho', direccion: 'Av. Siempre Viva 742', comuna: 'Providencia', metodo: 'tarjeta', tarjeta }

  it('no devuelve errores con un despacho y una tarjeta válidos', () => {
    expect(validarCheckout(base, HOY)).toEqual({})
  })

  it('solo despacha a comunas de la Región Metropolitana', () => {
    expect(validarCheckout({ ...base, comuna: 'Viña del Mar' }, HOY).comuna).toMatch(/Región Metropolitana/)
    expect(validarCheckout({ ...base, comuna: '' }, HOY).comuna).toMatch(/obligatoria/)
  })

  it('no pide dirección ni comuna si se retira en tienda', () => {
    expect(validarCheckout({ ...base, entrega: 'retiro', direccion: '', comuna: '' }, HOY)).toEqual({})
  })

  it('el pago en efectivo solo está disponible con retiro', () => {
    expect(validarCheckout({ ...base, metodo: 'efectivo' }, HOY).metodo).toBeDefined()
    expect(validarCheckout({ ...base, entrega: 'retiro', metodo: 'efectivo' }, HOY)).toEqual({})
  })

  it('marca todos los datos de tarjeta vacíos', () => {
    const vacia = { titular: '', numero: '', vencimiento: '', cvv: '' }
    const errores = validarCheckout({ ...base, tarjeta: vacia }, HOY)
    expect(Object.keys(errores).sort()).toEqual(['cvv', 'numero', 'titular', 'vencimiento'])
  })
})

describe('descripciones del pedido', () => {
  it('describe la entrega y el pago para el resumen de compra', () => {
    expect(describirEntrega({ tipo: 'despacho', direccion: 'Calle 1', comuna: 'Ñuñoa' })).toBe('Despacho a Calle 1, Ñuñoa')
    expect(describirEntrega({ tipo: 'retiro' })).toBe('Retiro en tienda')
    expect(describirPago({ metodo: 'tarjeta', ultimos4: '1111' })).toBe('Tarjeta terminada en 1111')
    expect(describirPago({ metodo: 'transferencia' })).toBe('Transferencia bancaria')
  })

  it('convierte un pedido del backend al formato de las descripciones', () => {
    const pedido = { tipoEntrega: 'despacho', direccion: 'Calle 1', comuna: 'Maipú', metodoPago: 'tarjeta', ultimos4: '4242' }
    expect(describirEntrega(entregaDe(pedido))).toBe('Despacho a Calle 1, Maipú')
    expect(describirPago(pagoDe(pedido))).toBe('Tarjeta terminada en 4242')
  })
})
