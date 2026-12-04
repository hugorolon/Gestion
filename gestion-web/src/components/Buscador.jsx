import { useEffect, useRef, useState } from 'react'
import { useDebounce } from '../utils/useListado'

// Campo de búsqueda con lista desplegable. Se usa para elegir clientes y productos.
// fnBuscar(texto) → Promise<{ items }>, renderItem(item) → texto a mostrar.
export default function Buscador({ fnBuscar, renderItem, onSeleccionar, placeholder, autoFocus }) {
  const [texto, setTexto] = useState('')
  const [items, setItems] = useState([])
  const [abierto, setAbierto] = useState(false)
  const [activo, setActivo] = useState(0)
  const textoRetrasado = useDebounce(texto, 250)
  const contenedor = useRef(null)
  const textoActual = useRef('') // para descartar respuestas de búsquedas viejas

  useEffect(() => {
    if (!abierto) return
    let cancelado = false
    fnBuscar(textoRetrasado)
      .then((r) => {
        if (cancelado || textoRetrasado !== textoActual.current) return
        setItems(r.items)
        setActivo(0)
      })
      .catch(() => !cancelado && setItems([]))
    return () => {
      cancelado = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textoRetrasado, abierto])

  useEffect(() => {
    const cerrar = (e) => contenedor.current && !contenedor.current.contains(e.target) && setAbierto(false)
    document.addEventListener('mousedown', cerrar)
    return () => document.removeEventListener('mousedown', cerrar)
  }, [])

  function elegir(item) {
    onSeleccionar(item)
    setTexto('')
    textoActual.current = ''
    setAbierto(false)
  }

  function teclado(e) {
    if (!abierto || items.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActivo((a) => Math.min(a + 1, items.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActivo((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      elegir(items[activo])
    } else if (e.key === 'Escape') {
      setAbierto(false)
    }
  }

  return (
    <div className="buscador" ref={contenedor}>
      <input
        value={texto}
        placeholder={placeholder}
        autoFocus={autoFocus}
        onChange={(e) => {
          setTexto(e.target.value)
          textoActual.current = e.target.value
          setItems([]) // evita elegir un resultado de la búsqueda anterior
          setAbierto(true)
        }}
        onFocus={() => setAbierto(true)}
        onKeyDown={teclado}
      />
      {abierto && items.length > 0 && (
        <ul className="buscador-lista">
          {items.map((item, i) => (
            <li
              key={item.id}
              className={i === activo ? 'activo' : ''}
              onMouseDown={(e) => {
                e.preventDefault()
                elegir(item)
              }}
              onMouseEnter={() => setActivo(i)}
            >
              {renderItem(item)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
