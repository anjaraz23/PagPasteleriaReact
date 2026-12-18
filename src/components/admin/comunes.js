export const ETIQUETAS = ['Favorito', 'Nuevo', 'Oferta']

export const ESTADOS_PEDIDO = [
  'Confirmado',
  'En preparación',
  'Listo para retiro',
  'En camino',
  'Entregado',
  'Cancelado'
]

export const ESTADOS_ENCARGO = [
  'Pendiente',
  'Confirmado',
  'En preparación',
  'Listo para retiro',
  'Entregado',
  'Cancelado'
]

// Clase de color del estado: "En preparación" -> "estado-en-preparacion"
export const claseEstado = (estado) =>
  'estado-' + (estado || 'Confirmado').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-')

export const METODOS_PAGO = {
  tarjeta: 'Tarjeta',
  transferencia: 'Transferencia',
  efectivo: 'Efectivo (al retirar)'
}

// Los ingredientes se guardan en "detalle" como "Ingredientes: a, b, c"
export const ingredientesDe = (detalle) => (detalle || '').replace(/^\s*Ingredientes:\s*/i, '')
export const detalleDesde = (ingredientes) => {
  const limpio = ingredientes.trim()
  return limpio ? `Ingredientes: ${limpio}` : ''
}

export const imagenValida = (valor) =>
  valor.startsWith('/') || valor.startsWith('http') || valor.startsWith('data:image/')

// Reduce la foto antes de guardarla para que no pese demasiado en la base de datos
export function fotoADataUrl(archivo, maximo = 800) {
  return new Promise((resolve, reject) => {
    if (!archivo.type.startsWith('image/')) {
      reject(new Error('El archivo debe ser una imagen.'))
      return
    }
    const url = URL.createObjectURL(archivo)
    const img = new Image()
    img.onload = () => {
      const escala = Math.min(1, maximo / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * escala)
      canvas.height = Math.round(img.height * escala)
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('No se pudo leer la imagen.'))
    }
    img.src = url
  })
}

export const nombreCompleto = (u) => [u?.nombre, u?.apellidos].filter(Boolean).join(' ')

export const formatoFecha = (fecha) =>
  fecha ? new Date(fecha).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' }) : '—'
