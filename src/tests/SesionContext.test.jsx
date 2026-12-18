import { describe, it, expect } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { SesionProvider, useSesion } from '../context/SesionContext.jsx'
import { TOKEN_KEY, SESION_EXPIRADA } from '../services/api.js'

const montar = () => renderHook(() => useSesion(), { wrapper: SesionProvider })

// Arma un JWT de prueba (sin firma real): solo importa el payload
const jwt = (payload) => `cabecera.${btoa(JSON.stringify(payload))}.firma`

describe('SesionProvider', () => {
  it('parte sin usuario', () => {
    expect(montar().result.current.usuario).toBeNull()
  })

  it('iniciarSesion normaliza el usuario y lo guarda en sessionStorage', () => {
    const { result } = montar()
    act(() => result.current.iniciarSesion({ nombre: 'Ana', correo: 'ana@gmail.com' }))

    const esperado = {
      nombre: 'Ana',
      email: 'ana@gmail.com',
      correo: 'ana@gmail.com',
      rol: 'cliente',
      role: 'cliente'
    }
    expect(result.current.usuario).toEqual(esperado)
    expect(JSON.parse(sessionStorage.getItem('usuarioActivo'))).toEqual(esperado)
  })

  it('toma el correo y el rol del token cuando la respuesta del login los trae ahí', () => {
    const { result } = montar()
    const token = jwt({ sub: 'admin@gmail.com', role: 'ADMIN' })
    act(() => result.current.iniciarSesion({ token }))

    expect(sessionStorage.getItem(TOKEN_KEY)).toBe(token)
    expect(result.current.usuario).toMatchObject({ email: 'admin@gmail.com', nombre: 'admin', role: 'admin' })
    expect(result.current.usuario.token).toBeUndefined() // el token no se copia al usuario
  })

  it('cerrarSesion limpia el estado, el usuario y el token', () => {
    const { result } = montar()
    act(() => result.current.iniciarSesion({ token: jwt({ sub: 'ana@gmail.com' }) }))
    act(() => result.current.cerrarSesion())
    expect(result.current.usuario).toBeNull()
    expect(sessionStorage.getItem('usuarioActivo')).toBeNull()
    expect(sessionStorage.getItem(TOKEN_KEY)).toBeNull()
  })

  it('cierra la sesión cuando la API avisa que el token expiró', () => {
    const { result } = montar()
    act(() => result.current.iniciarSesion({ nombre: 'Ana', correo: 'ana@gmail.com' }))
    act(() => {
      window.dispatchEvent(new Event(SESION_EXPIRADA))
    })
    expect(result.current.usuario).toBeNull()
  })

  it('recupera la sesión guardada al iniciar', () => {
    sessionStorage.setItem('usuarioActivo', JSON.stringify({ nombre: 'Luis' }))
    expect(montar().result.current.usuario).toEqual({ nombre: 'Luis' })
  })

  it('ignora una sesión guardada que no es JSON válido', () => {
    sessionStorage.setItem('usuarioActivo', '{roto')
    expect(montar().result.current.usuario).toBeNull()
  })
})
