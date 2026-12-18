// Creamy solo atiende y despacha dentro de la Región Metropolitana.
// Si se agregan comunas aquí, agrégalas también en el backend
// (auth UserService.COMUNAS_RM y compra CompraService.COMUNAS_DESPACHO).
export const REGION = 'Región Metropolitana'

export const COMUNAS_RM = [
  'Alhué', 'Buin', 'Calera de Tango', 'Cerrillos', 'Cerro Navia',
  'Colina', 'Conchalí', 'Curacaví', 'El Bosque', 'El Monte',
  'Estación Central', 'Huechuraba', 'Independencia', 'Isla de Maipo', 'La Cisterna',
  'La Florida', 'La Granja', 'La Pintana', 'La Reina', 'Lampa',
  'Las Condes', 'Lo Barnechea', 'Lo Espejo', 'Lo Prado', 'Macul',
  'Maipú', 'María Pinto', 'Melipilla', 'Ñuñoa', 'Padre Hurtado',
  'Paine', 'Pedro Aguirre Cerda', 'Peñaflor', 'Peñalolén', 'Pirque',
  'Providencia', 'Pudahuel', 'Puente Alto', 'Quilicura', 'Quinta Normal',
  'Recoleta', 'Renca', 'San Bernardo', 'San Joaquín', 'San José de Maipo',
  'San Miguel', 'San Pedro', 'San Ramón', 'Santiago', 'Talagante',
  'Til Til', 'Vitacura'
]

export const esComunaValida = (comuna) => COMUNAS_RM.includes(comuna)
