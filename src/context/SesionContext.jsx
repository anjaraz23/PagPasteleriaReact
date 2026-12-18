import React, { createContext, useContext, useEffect, useState } from 'react'
import { TOKEN_KEY, SESION_EXPIRADA } from '../services/api.js'

const SesionContext = createContext(null)

const leerUsuario = () => {
  try {
    return JSON.parse(sessionStorage.getItem('usuarioActivo') || 'null')
  } catch {
    return null
  }
}

// Extrae el payload del JWT (sub = correo, role = rol)
const decodificarToken = (token) => {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(payload))
  } catch {
    return {}
  }
}

export function SesionProvider({ children }) {
  const [usuario, setUsuario] = useState(leerUsuario)

  const cerrarSesion = () => {
    sessionStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem('usuarioActivo')
    setUsuario(null)
  }

  // Si el backend responde 401 (token vencido), se cierra la sesión en todo el sitio
  useEffect(() => {
    window.addEventListener(SESION_EXPIRADA, cerrarSesion)
    return () => window.removeEventListener(SESION_EXPIRADA, cerrarSesion)
  }, [])

  const iniciarSesion = (respuestaAuth) => {
    let claims = {}
    if (respuestaAuth?.token) {
      sessionStorage.setItem(TOKEN_KEY, respuestaAuth.token)
      claims = decodificarToken(respuestaAuth.token)
    }

    const base = respuestaAuth?.usuario || respuestaAuth || {}
    const datos = { ...base }
    delete datos.token
    delete datos.status
    const rol = (claims.role || base.role || base.rol || 'cliente').toLowerCase()
    const email = base.email || base.correo || claims.sub || ''

    const datosUsuario = {
      ...datos,
      nombre: base.nombre || email.split('@')[0],
      email,
      correo: email,
      rol,
      role: rol,
    }

    sessionStorage.setItem('usuarioActivo', JSON.stringify(datosUsuario))
    setUsuario(datosUsuario)
  }

  return (
    <SesionContext.Provider value={{ usuario, iniciarSesion, cerrarSesion }}>
      {children}
    </SesionContext.Provider>
  )
}

export const useSesion = () => useContext(SesionContext)
