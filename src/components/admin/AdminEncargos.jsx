import { Fragment, useEffect, useState } from 'react'
import { compraService } from '../../services/creamyServices.js'
import Aviso from './Aviso.jsx'
import { ESTADOS_ENCARGO, claseEstado, formatoFecha, imagenValida } from './comunes.js'
import { diasParaEntrega, fechaEntrega, numeroEncargo, resumenEncargo, sanitizarHtml } from '../../utils/encargos.js'

const CERRADOS = ['Entregado', 'Cancelado']

// Aviso de cuánto falta para entregar un encargo que sigue abierto
function plazo(e) {
  if (CERRADOS.includes(e.estado)) return null
  const dias = diasParaEntrega(e.fechaEntrega)
  if (dias == null) return null
  if (dias < 0) return { texto: 'Atrasado', clase: 'plazo-atrasado' }
  if (dias === 0) return { texto: 'Hoy', clase: 'plazo-urgente' }
  if (dias <= 3) return { texto: dias === 1 ? 'Mañana' : `En ${dias} días`, clase: 'plazo-urgente' }
  return null
}

export default function AdminEncargos() {
  const [encargos, setEncargos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [abierto, setAbierto] = useState(null)
  const [aviso, setAviso] = useState(null)

  const cargar = async () => {
    setCargando(true)
    try {
      setEncargos(await compraService.obtenerEncargos())
    } catch (err) {
      setAviso({ tipo: 'error', texto: err.message })
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    let activo = true
    compraService
      .obtenerEncargos()
      .then((lista) => activo && setEncargos(lista))
      .catch((err) => activo && setAviso({ tipo: 'error', texto: err.message }))
      .finally(() => activo && setCargando(false))
    return () => {
      activo = false
    }
  }, [])

  const texto = busqueda.trim().toLowerCase()
  const visibles = encargos.filter((e) => {
    if (filtroEstado !== 'todos' && (e.estado || 'Pendiente') !== filtroEstado) return false
    return [numeroEncargo(e), e.nombre, e.correo, e.contacto, e.torta].some((v) =>
      (v || '').toLowerCase().includes(texto)
    )
  })

  const conteo = (estado) => encargos.filter((e) => (e.estado || 'Pendiente') === estado).length
  const abiertos = encargos.filter((e) => !CERRADOS.includes(e.estado)).length

  const cambiarEstado = async (e, estado) => {
    const anterior = e.estado
    setEncargos((lista) => lista.map((x) => (x.id === e.id ? { ...x, estado } : x)))
    try {
      await compraService.actualizarEncargo(e.id, { estado })
      setAviso({ tipo: 'ok', texto: `Encargo ${numeroEncargo(e)} ahora está "${estado}".` })
    } catch (err) {
      setEncargos((lista) => lista.map((x) => (x.id === e.id ? { ...x, estado: anterior } : x)))
      setAviso({ tipo: 'error', texto: err.message })
    }
  }

  const borrar = async (e) => {
    if (!window.confirm(`¿Eliminar el encargo ${numeroEncargo(e)} de ${e.nombre}? Esta acción no se puede deshacer.`)) return
    try {
      await compraService.eliminarEncargo(e.id)
      setEncargos((lista) => lista.filter((x) => x.id !== e.id))
      setAviso({ tipo: 'ok', texto: `Encargo ${numeroEncargo(e)} eliminado.` })
    } catch (err) {
      setAviso({ tipo: 'error', texto: err.message })
    }
  }

  return (
    <section>
      <div className="admin-barra">
        <div>
          <h1 className="admin-titulo">Encargos</h1>
          <p className="admin-subtitulo">
            {encargos.length} encargos · {abiertos} por completar
          </p>
        </div>
        <div className="admin-acciones">
          <button type="button" className="btn btn-small" onClick={cargar} disabled={cargando}>
            {cargando ? 'Actualizando...' : 'Actualizar'}
          </button>
        </div>
      </div>

      <Aviso aviso={aviso} onCerrar={() => setAviso(null)} />

      <div className="admin-chips" role="group" aria-label="Filtrar por estado">
        <button type="button" className={`chip ${filtroEstado === 'todos' ? 'activo' : ''}`} onClick={() => setFiltroEstado('todos')}>
          Todos <span>{encargos.length}</span>
        </button>
        {ESTADOS_ENCARGO.map((s) => (
          <button key={s} type="button" className={`chip ${filtroEstado === s ? 'activo' : ''}`} onClick={() => setFiltroEstado(s)}>
            {s} <span>{conteo(s)}</span>
          </button>
        ))}
      </div>

      <div className="admin-filtros">
        <input
          type="search"
          className="input-admin buscar"
          placeholder="Buscar por número, cliente, contacto o torta..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      <div className="tabla-scroll">
        <table className="tabla-admin">
          <thead>
            <tr>
              <th>Encargo</th>
              <th>Cliente</th>
              <th>Torta</th>
              <th>Entrega</th>
              <th>Estado</th>
              <th className="text-end">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {cargando && encargos.length === 0 && (
              <tr><td colSpan="6" className="tabla-vacia">Cargando encargos...</td></tr>
            )}
            {!cargando && visibles.length === 0 && (
              <tr><td colSpan="6" className="tabla-vacia">No hay encargos que coincidan.</td></tr>
            )}
            {visibles.map((e) => {
              const aviso = plazo(e)
              const estado = e.estado || 'Pendiente'
              return (
                <Fragment key={e.id}>
                  <tr className={abierto === e.id ? 'fila-abierta' : ''}>
                    <td className="celda-texto">
                      <strong>{numeroEncargo(e)}</strong>
                      <small>{formatoFecha(e.creado)}</small>
                    </td>
                    <td className="celda-texto">
                      {e.nombre}
                      <small>{e.contacto}</small>
                    </td>
                    <td className="celda-texto">
                      {e.torta}
                      <small>{resumenEncargo(e)}</small>
                    </td>
                    <td className="celda-texto">
                      {fechaEntrega(e.fechaEntrega)}
                      {aviso && <span className={`plazo-encargo ${aviso.clase}`}>{aviso.texto}</span>}
                    </td>
                    <td>
                      <select
                        className={`select-estado ${claseEstado(estado)}`}
                        value={estado}
                        onChange={(ev) => cambiarEstado(e, ev.target.value)}
                        aria-label={`Estado del encargo ${numeroEncargo(e)}`}
                      >
                        {ESTADOS_ENCARGO.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                    <td className="text-end">
                      <div className="acciones-fila">
                        <button
                          type="button"
                          className="btn btn-small"
                          aria-expanded={abierto === e.id}
                          onClick={() => setAbierto(abierto === e.id ? null : e.id)}
                        >
                          {abierto === e.id ? 'Ocultar' : 'Detalle'}
                        </button>
                        <button type="button" className="btn btn-small btn-peligro" onClick={() => borrar(e)}>Eliminar</button>
                      </div>
                    </td>
                  </tr>
                  {abierto === e.id && (
                    <tr className="fila-detalle">
                      <td colSpan="6">
                        <div className="pedido-detalle-admin encargo-detalle-admin">
                          <dl>
                            <dt>Torta</dt><dd>{e.torta}</dd>
                            <dt>Tamaño</dt><dd>{resumenEncargo(e)}</dd>
                            <dt>Sin</dt><dd>{e.quitar || 'Receta original'}</dd>
                            <dt>Entrega</dt><dd>{fechaEntrega(e.fechaEntrega)}</dd>
                            <dt>Contacto</dt><dd>{e.contacto}</dd>
                            <dt>Cuenta</dt><dd>{e.correo || 'Sin cuenta'}</dd>
                          </dl>
                          <div>
                            <h3 className="encargo-detalle-titulo">Diseño personalizado</h3>
                            {e.diseno ? (
                              <div className="encargo-diseno" dangerouslySetInnerHTML={{ __html: sanitizarHtml(e.diseno) }} />
                            ) : (
                              <p className="encargo-sin-diseno">Sin diseño personalizado.</p>
                            )}
                            {e.foto && imagenValida(e.foto) && (
                              <img className="encargo-foto" src={e.foto} alt={`Foto de referencia del encargo ${numeroEncargo(e)}`} />
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
