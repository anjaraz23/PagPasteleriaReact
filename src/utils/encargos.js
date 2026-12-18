const CLAVE = 'encargosCreamy'

export const leerEncargos = () => {
  try {
    return JSON.parse(localStorage.getItem(CLAVE)) || []
  } catch {
    return []
  }
}

// Puede lanzar un error si el almacenamiento del navegador está lleno
export function guardarEncargo(encargo) {
  localStorage.setItem(CLAVE, JSON.stringify([...leerEncargos(), encargo]))
}

// Reduce la foto (máx. 800 px, JPEG) para que quepa en el almacenamiento del navegador
export function comprimirImagen(archivo, maxLado = 800, calidad = 0.7) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader()
    lector.onerror = reject
    lector.onload = () => {
      const img = new Image()
      img.onerror = reject
      img.onload = () => {
        const escala = Math.min(1, maxLado / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * escala)
        canvas.height = Math.round(img.height * escala)
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#ffffff' // fondo blanco para PNG con transparencia
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', calidad))
      }
      img.src = lector.result
    }
    lector.readAsDataURL(archivo)
  })
}

// Utilidades de los encargos de tortas (los usa el panel admin y "Mis compras")

export const numeroEncargo = (encargo) => `ENC-${String(encargo?.id ?? '').padStart(4, '0')}`

// La fecha de entrega llega como "2026-12-24" (sin hora): se lee como fecha local
export const fechaEntrega = (fecha) =>
  fecha
    ? new Date(`${fecha}T00:00`).toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    : '—'

// Días que faltan para la entrega (negativo si ya pasó)
export function diasParaEntrega(fecha, hoy = new Date()) {
  if (!fecha) return null
  const entrega = new Date(`${fecha}T00:00`)
  const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  return Math.round((entrega - inicio) / 86400000)
}

export const resumenEncargo = (e) =>
  [
    e?.pisos ? `${e.pisos} ${e.pisos === 1 ? 'piso' : 'pisos'}` : null,
    e?.personas ? `${e.personas} personas` : null,
    e?.sabor || null
  ]
    .filter(Boolean)
    .join(' · ')

// El diseño viene del editor como HTML. Antes de mostrarlo se dejan solo las etiquetas de
// formato del editor y se quitan todos los atributos, para que nadie pueda inyectar código
const PERMITIDAS = new Set(['P', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'UL', 'OL', 'LI', 'H1', 'H2', 'H3', 'BLOCKQUOTE'])

export function sanitizarHtml(html) {
  if (!html) return ''
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html')
  const limpiar = (nodo) => {
    for (const hijo of [...nodo.childNodes]) {
      if (hijo.nodeType === Node.TEXT_NODE) continue
      if (hijo.nodeType !== Node.ELEMENT_NODE) {
        hijo.remove()
        continue
      }
      limpiar(hijo)
      if (PERMITIDAS.has(hijo.tagName)) {
        for (const attr of [...hijo.attributes]) hijo.removeAttribute(attr.name)
      } else if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'TEMPLATE'].includes(hijo.tagName)) {
        hijo.remove()
      } else {
        hijo.replaceWith(...hijo.childNodes) // etiqueta desconocida: se conserva solo su texto
      }
    }
  }
  const raiz = doc.body.firstChild
  limpiar(raiz)
  return raiz.innerHTML
}
