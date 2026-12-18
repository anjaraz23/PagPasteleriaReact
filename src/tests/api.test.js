import { describe, it, expect, vi, afterEach } from 'vitest'
import { apiRequest, TOKEN_KEY, SESION_EXPIRADA } from '../services/api.js'

// Respuesta falsa de fetch con el estado y el cuerpo indicados
const responder = (status, cuerpo) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    text: async () => (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo))
  })

afterEach(() => {
  vi.restoreAllMocks()
})

describe('apiRequest', () => {
  it('devuelve el JSON de la respuesta', async () => {
    responder(200, { id: 1, nombre: 'Torta' })
    await expect(apiRequest('/productos/1')).resolves.toEqual({ id: 1, nombre: 'Torta' })
  })

  it('envía el token guardado en la cabecera Authorization', async () => {
    sessionStorage.setItem(TOKEN_KEY, 'abc123')
    const fetch = responder(200, [])
    await apiRequest('/compras')
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer abc123')
  })

  it('una respuesta vacía (204) devuelve null', async () => {
    responder(204, '')
    await expect(apiRequest('/productos/1', { method: 'DELETE' })).resolves.toBeNull()
  })

  it('usa el mensaje de error del microservicio', async () => {
    responder(400, { error: 'Bad Request', message: 'La comuna debe ser de la Región Metropolitana' })
    await expect(apiRequest('/auth/register')).rejects.toThrow('La comuna debe ser de la Región Metropolitana')
  })

  it('usa el mensaje de error del gateway', async () => {
    responder(403, { error: 'Acceso denegado: requiere rol admin' })
    await expect(apiRequest('/auth/usuarios')).rejects.toThrow('Acceso denegado: requiere rol admin')
  })

  it('no muestra el HTML de una página de error del servidor', async () => {
    responder(502, '<html><body><h1>502 Bad Gateway</h1></body></html>')
    await expect(apiRequest('/productos')).rejects.toThrow('El servidor no está disponible en este momento (error 502)')
  })

  it('avisa que la sesión expiró si hay token y la API responde 401', async () => {
    sessionStorage.setItem(TOKEN_KEY, 'vencido')
    const escucha = vi.fn()
    window.addEventListener(SESION_EXPIRADA, escucha)
    responder(401, { error: 'Token JWT inválido o expirado' })

    await expect(apiRequest('/compras')).rejects.toThrow('Token JWT inválido o expirado')
    expect(escucha).toHaveBeenCalledTimes(1)
    window.removeEventListener(SESION_EXPIRADA, escucha)
  })

  it('un login fallido no cierra la sesión', async () => {
    sessionStorage.setItem(TOKEN_KEY, 'otro')
    const escucha = vi.fn()
    window.addEventListener(SESION_EXPIRADA, escucha)
    responder(401, { error: 'Credenciales inválidas' })

    await expect(apiRequest('/auth/login', { method: 'POST' })).rejects.toThrow('Credenciales inválidas')
    expect(escucha).not.toHaveBeenCalled()
    window.removeEventListener(SESION_EXPIRADA, escucha)
  })

  it('explica el problema si el backend no responde', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(apiRequest('/productos')).rejects.toThrow(/No se pudo conectar con el servidor/)
  })
})
