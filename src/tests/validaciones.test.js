import { describe, it, expect } from 'vitest'
import {
  calcularDigitoVerificador,
  validarRun,
  validarCorreo,
  validarPassword,
  validarContacto,
  validarProducto
} from '../utils/validaciones.js'

describe('RUN chileno (Módulo 11)', () => {
  it('calcula el dígito verificador, incluidos los casos 0 y K', () => {
    expect(calcularDigitoVerificador('11111111')).toBe('1')
    expect(calcularDigitoVerificador('12345678')).toBe('5')
    expect(calcularDigitoVerificador('10000013')).toBe('K')
    expect(calcularDigitoVerificador('10000004')).toBe('0')
  })

  it('acepta RUN válidos sin puntos ni guion, con K mayúscula o minúscula', () => {
    expect(validarRun('123456785')).toBe(true)
    expect(validarRun('10000013K')).toBe(true)
    expect(validarRun('10000013k')).toBe(true)
  })

  it('rechaza dígito verificador incorrecto, formato con puntos o largo fuera de rango', () => {
    expect(validarRun('123456784')).toBe(false)
    expect(validarRun('12.345.678-5')).toBe(false)
    expect(validarRun('12345')).toBe(false)
  })
})

describe('validarCorreo', () => {
  it('solo acepta los dominios permitidos', () => {
    expect(validarCorreo('ana@gmail.com')).toBe(true)
    expect(validarCorreo('ana@duocuc.cl')).toBe(true)
    expect(validarCorreo('profe@profesor.duocuc.cl')).toBe(true)
    expect(validarCorreo('ana@hotmail.com')).toBe(false)
  })

  it('rechaza formatos inválidos y correos de más de 100 caracteres', () => {
    expect(validarCorreo('ana@')).toBe(false)
    expect(validarCorreo('sin-arroba.com')).toBe(false)
    expect(validarCorreo(`${'a'.repeat(95)}@gmail.com`)).toBe(false)
  })
})

describe('validarPassword', () => {
  it('exige entre 4 y 10 caracteres permitidos', () => {
    expect(validarPassword('abcd')).toBe(true)
    expect(validarPassword('Clave_123!')).toBe(true)
    expect(validarPassword('abc')).toBe(false)
    expect(validarPassword('demasiadolarga')).toBe(false)
    expect(validarPassword('con espacio')).toBe(false)
  })
})

describe('validarContacto', () => {
  const valido = { nombre: 'Ana Pérez', email: 'ana@gmail.com', mensaje: 'Quisiera cotizar una torta para 30 personas.' }

  it('no devuelve errores con datos válidos', () => {
    expect(validarContacto(valido)).toEqual({})
  })

  it('marca cada campo inválido con su mensaje', () => {
    const errores = validarContacto({ nombre: 'A1', email: 'no-es-correo', mensaje: 'corto' })
    expect(Object.keys(errores).sort()).toEqual(['email', 'mensaje', 'nombre'])
  })

  it('rechaza nombres con números y mensajes de más de 500 caracteres', () => {
    expect(validarContacto({ ...valido, nombre: 'Ana 2' }).nombre).toMatch(/letras/)
    expect(validarContacto({ ...valido, mensaje: 'x'.repeat(501) }).mensaje).toMatch(/500/)
  })
})

describe('validarProducto', () => {
  const valido = { nombre: 'Kuchen', precio: '3490', categoria: 'Kuchen', descripcion: 'Kuchen de manzana casero', imagen: '/images/k.jpg' }

  it('no devuelve errores con datos válidos', () => {
    expect(validarProducto(valido)).toEqual({})
  })

  it('no permite nombres repetidos (sin importar mayúsculas)', () => {
    expect(validarProducto(valido, [{ nombre: 'KUCHEN' }]).nombre).toMatch(/Ya existe/)
  })

  it('valida precio entero positivo e imagen con ruta o URL', () => {
    const errores = validarProducto({ ...valido, precio: '10.5', imagen: 'foto.jpg' })
    expect(errores.precio).toBeDefined()
    expect(errores.imagen).toBeDefined()
  })
})
