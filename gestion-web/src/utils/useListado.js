import { useCallback, useEffect, useState } from 'react'

// Hook para pantallas con listado paginado + filtros.
// fnListar recibe los filtros (incluida la página) y devuelve { items, pagina, totalPaginas, total }.
export function useListado(fnListar, filtrosIniciales = {}) {
  const [filtros, setFiltros] = useState({ pagina: 1, ...filtrosIniciales })
  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const recargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      setDatos(await fnListar(filtros))
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(filtros)])

  useEffect(() => {
    recargar()
  }, [recargar])

  // Cambiar un filtro vuelve a la página 1.
  const filtrar = (cambios) => setFiltros((f) => ({ ...f, pagina: 1, ...cambios }))
  const irAPagina = (pagina) => setFiltros((f) => ({ ...f, pagina }))

  return { datos, cargando, error, filtros, filtrar, irAPagina, recargar }
}

// Retrasa un valor (para no llamar a la API en cada tecla del buscador).
export function useDebounce(valor, ms = 350) {
  const [retrasado, setRetrasado] = useState(valor)
  useEffect(() => {
    const t = setTimeout(() => setRetrasado(valor), ms)
    return () => clearTimeout(t)
  }, [valor, ms])
  return retrasado
}
