// Mensaje de resultado (éxito o error) que se muestra arriba de cada pestaña
export default function Aviso({ aviso, onCerrar }) {
  if (!aviso) return null
  return (
    <div className={`alert alert-${aviso.tipo === 'error' ? 'danger' : 'success'} admin-aviso`} role="status">
      <span>{aviso.texto}</span>
      <button type="button" className="btn-close" aria-label="Cerrar aviso" onClick={onCerrar} />
    </div>
  )
}
