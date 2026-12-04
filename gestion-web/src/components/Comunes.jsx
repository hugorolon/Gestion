// Componentes pequeños reutilizados en varias pantallas.
import { useEffect } from 'react'

export function Modal({ titulo, onCerrar, children, ancho = 520 }) {
  useEffect(() => {
    const alPresionar = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [onCerrar])

  return (
    <div className="modal-fondo" onMouseDown={onCerrar}>
      <div className="modal" style={{ maxWidth: ancho }} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-cabecera">
          <h2>{titulo}</h2>
          <button className="btn-cerrar" onClick={onCerrar} aria-label="Cerrar">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Alerta({ tipo = 'error', children }) {
  if (!children) return null
  return <div className={`alerta alerta-${tipo}`}>{children}</div>
}

export function Paginacion({ datos, onCambiar }) {
  if (!datos || datos.totalPaginas <= 1) return null
  return (
    <div className="paginacion">
      <button className="btn" disabled={datos.pagina <= 1} onClick={() => onCambiar(datos.pagina - 1)}>
        ‹ Anterior
      </button>
      <span>
        Página {datos.pagina} de {datos.totalPaginas} · {datos.total} registros
      </span>
      <button className="btn" disabled={datos.pagina >= datos.totalPaginas} onClick={() => onCambiar(datos.pagina + 1)}>
        Siguiente ›
      </button>
    </div>
  )
}

export function Cargando() {
  return <div className="cargando">Cargando…</div>
}

export function Campo({ etiqueta, children, ayuda }) {
  return (
    <label className="campo">
      <span>{etiqueta}</span>
      {children}
      {ayuda && <small>{ayuda}</small>}
    </label>
  )
}

export function Estado({ valor }) {
  const clase = valor === 'Anulada' || valor === 'Inactivo' ? 'chip-rojo' : 'chip-verde'
  return <span className={`chip ${clase}`}>{valor}</span>
}
