import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { clientesApi, facturasApi, productosApi } from '../api/servicios'
import Buscador from '../components/Buscador'
import { Alerta, Campo } from '../components/Comunes'
import { calcularLinea, formatoNumero } from '../utils/formato'

export default function FacturaNueva() {
  const navigate = useNavigate()
  const [cliente, setCliente] = useState(null)
  const [lineas, setLineas] = useState([])
  const [observacion, setObservacion] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  function agregarProducto(p) {
    // Si ya está en la factura, suma 1 a la cantidad en lugar de duplicar la línea.
    const existente = lineas.find((l) => l.producto.id === p.id)
    if (existente) {
      setLineas(lineas.map((l) => (l === existente ? { ...l, cantidad: Number(l.cantidad) + 1 } : l)))
    } else {
      setLineas([...lineas, { producto: p, cantidad: 1, precio: p.precioVenta }])
    }
  }

  const cambiarLinea = (i, campo, valor) => setLineas(lineas.map((l, j) => (j === i ? { ...l, [campo]: valor } : l)))
  const quitarLinea = (i) => setLineas(lineas.filter((_, j) => j !== i))

  const calculadas = lineas.map((l) => ({ ...l, ...calcularLinea(l.cantidad, l.precio, l.producto.porcentajeIva) }))
  const subTotal = calculadas.reduce((s, l) => s + l.subTotal, 0)
  const totalIva = calculadas.reduce((s, l) => s + l.iva, 0)

  async function emitir() {
    setError('')
    if (!cliente) return setError('Selecciona un cliente.')
    if (lineas.length === 0) return setError('Agrega al menos un producto.')
    if (lineas.some((l) => !(Number(l.cantidad) > 0))) return setError('Todas las cantidades deben ser mayores a cero.')

    setGuardando(true)
    try {
      const factura = await facturasApi.crear({
        clienteId: cliente.id,
        observacion: observacion || null,
        lineas: lineas.map((l) => ({
          productoId: l.producto.id,
          cantidad: Number(l.cantidad),
          // Solo se envía el precio si se modificó; si no, el backend usa el precio del producto.
          precioUnitario: Number(l.precio) === l.producto.precioVenta ? null : Number(l.precio),
        })),
      })
      navigate(`/facturas/${factura.id}`, { replace: true, state: { recienCreada: true } })
    } catch (err) {
      setError(err.message)
      setGuardando(false)
    }
  }

  return (
    <>
      <div className="cabecera">
        <h1>Nueva factura</h1>
        <Link to="/facturas" className="btn">
          Volver
        </Link>
      </div>

      <Alerta>{error}</Alerta>

      <div className="tarjeta">
        <Campo etiqueta="Cliente *">
          {cliente ? (
            <div className="filtro-seleccionado">
              {cliente.razonSocial} — {cliente.numeroDocumento}
              <button className="btn-cerrar" onClick={() => setCliente(null)}>
                ×
              </button>
            </div>
          ) : (
            <Buscador
              autoFocus
              placeholder="Buscar cliente por nombre o documento…"
              fnBuscar={(t) => clientesApi.listar({ buscar: t, tamanoPagina: 10 })}
              renderItem={(c) => `${c.razonSocial} — ${c.numeroDocumento}`}
              onSeleccionar={setCliente}
            />
          )}
        </Campo>
      </div>

      <div className="tarjeta">
        <Campo etiqueta="Agregar producto">
          <Buscador
            placeholder="Buscar por código o descripción…"
            fnBuscar={(t) => productosApi.listar({ buscar: t, tamanoPagina: 10 })}
            renderItem={(p) => (
              <span className="item-producto">
                <span>
                  {p.codigo} — {p.descripcion}
                </span>
                <span className="gris">
                  {formatoNumero(p.precioVenta)} · stock {formatoNumero(p.stockActual)}
                </span>
              </span>
            )}
            onSeleccionar={agregarProducto}
          />
        </Campo>

        <div className="tabla-contenedor">
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th className="num">Stock</th>
                <th className="num" style={{ width: 110 }}>
                  Cantidad
                </th>
                <th className="num" style={{ width: 140 }}>
                  Precio unit.
                </th>
                <th className="num">IVA %</th>
                <th className="num">Subtotal</th>
                <th className="num">IVA</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {calculadas.map((l, i) => (
                <tr key={l.producto.id}>
                  <td>
                    {l.producto.codigo} — {l.producto.descripcion}
                  </td>
                  <td className={`num ${Number(l.cantidad) > l.producto.stockActual ? 'stock-bajo' : ''}`}>
                    {formatoNumero(l.producto.stockActual)}
                  </td>
                  <td className="num">
                    <input
                      className="input-num"
                      type="number"
                      min="0.001"
                      step="0.001"
                      value={l.cantidad}
                      onChange={(e) => cambiarLinea(i, 'cantidad', e.target.value)}
                    />
                  </td>
                  <td className="num">
                    <input
                      className="input-num"
                      type="number"
                      min="0"
                      step="0.01"
                      value={l.precio}
                      onChange={(e) => cambiarLinea(i, 'precio', e.target.value)}
                    />
                  </td>
                  <td className="num">{formatoNumero(l.producto.porcentajeIva)}</td>
                  <td className="num">{formatoNumero(l.subTotal)}</td>
                  <td className="num">{formatoNumero(l.iva)}</td>
                  <td>
                    <button className="btn btn-chico btn-peligro" onClick={() => quitarLinea(i)}>
                      Quitar
                    </button>
                  </td>
                </tr>
              ))}
              {lineas.length === 0 && (
                <tr>
                  <td colSpan={8} className="vacio">
                    Busca un producto para agregarlo.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="totales">
          <div>
            <span>Subtotal</span>
            <strong>{formatoNumero(subTotal)}</strong>
          </div>
          <div>
            <span>IVA</span>
            <strong>{formatoNumero(totalIva)}</strong>
          </div>
          <div className="total-final">
            <span>Total</span>
            <strong>{formatoNumero(subTotal + totalIva)}</strong>
          </div>
        </div>
      </div>

      <div className="tarjeta">
        <Campo etiqueta="Observación">
          <input value={observacion} onChange={(e) => setObservacion(e.target.value)} maxLength={500} />
        </Campo>
        <div className="modal-pie">
          <Link to="/facturas" className="btn">
            Cancelar
          </Link>
          <button className="btn btn-primario" onClick={emitir} disabled={guardando}>
            {guardando ? 'Emitiendo…' : 'Emitir factura'}
          </button>
        </div>
      </div>
    </>
  )
}
