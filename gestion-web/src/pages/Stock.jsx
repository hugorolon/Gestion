import { useState } from 'react'
import { productosApi, stockApi } from '../api/servicios'
import Buscador from '../components/Buscador'
import { Alerta, Campo, Cargando, Modal, Paginacion } from '../components/Comunes'
import { formatoFechaHora, formatoNumero } from '../utils/formato'
import { useListado } from '../utils/useListado'

const TIPOS = {
  entrada: { titulo: 'Entrada de mercadería', boton: 'Registrar entrada', exito: 'Entrada registrada' },
  salida: { titulo: 'Salida manual', boton: 'Registrar salida', exito: 'Salida registrada' },
  ajuste: { titulo: 'Ajuste por inventario', boton: 'Registrar ajuste', exito: 'Ajuste registrado' },
}

export default function Stock() {
  const [producto, setProducto] = useState(null) // filtro del kardex
  const { datos, cargando, error, filtros, filtrar, irAPagina, recargar } = useListado(stockApi.movimientos, {
    productoId: '',
    desde: '',
    hasta: '',
    tamanoPagina: 50,
  })
  const [operacion, setOperacion] = useState(null) // 'entrada' | 'salida' | 'ajuste'
  const [mensaje, setMensaje] = useState('')

  return (
    <>
      <div className="cabecera">
        <h1>Stock</h1>
        <div className="botones">
          <button className="btn btn-primario" onClick={() => setOperacion('entrada')}>
            + Entrada
          </button>
          <button className="btn" onClick={() => setOperacion('salida')}>
            − Salida
          </button>
          <button className="btn" onClick={() => setOperacion('ajuste')}>
            Ajuste de inventario
          </button>
        </div>
      </div>

      <h2 className="subtitulo">Movimientos (kardex)</h2>
      <div className="filtros">
        {producto ? (
          <div className="filtro-seleccionado">
            {producto.codigo} — {producto.descripcion}
            <button
              className="btn-cerrar"
              onClick={() => {
                setProducto(null)
                filtrar({ productoId: '' })
              }}
            >
              ×
            </button>
          </div>
        ) : (
          <Buscador
            placeholder="Filtrar por producto…"
            fnBuscar={(t) => productosApi.listar({ buscar: t, tamanoPagina: 10 })}
            renderItem={(p) => `${p.codigo} — ${p.descripcion}`}
            onSeleccionar={(p) => {
              setProducto(p)
              filtrar({ productoId: p.id })
            }}
          />
        )}
        <label className="campo-inline">
          Desde
          <input type="date" value={filtros.desde} onChange={(e) => filtrar({ desde: e.target.value })} />
        </label>
        <label className="campo-inline">
          Hasta
          <input type="date" value={filtros.hasta} onChange={(e) => filtrar({ hasta: e.target.value })} />
        </label>
      </div>

      <Alerta>{error}</Alerta>
      <Alerta tipo="exito">{mensaje}</Alerta>

      {cargando && !datos ? (
        <Cargando />
      ) : (
        <div className="tabla-contenedor">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Producto</th>
                <th>Tipo</th>
                <th className="num">Cantidad</th>
                <th className="num">Stock resultante</th>
                <th>Motivo</th>
                <th>Referencia</th>
              </tr>
            </thead>
            <tbody>
              {datos?.items.map((m) => (
                <tr key={m.id}>
                  <td>{formatoFechaHora(m.fecha)}</td>
                  <td>{m.productoCodigo}</td>
                  <td>
                    <span className={`chip chip-${m.tipo.toLowerCase()}`}>{m.tipo}</span>
                  </td>
                  <td className="num">{formatoNumero(m.cantidad)}</td>
                  <td className="num">{formatoNumero(m.stockResultante)}</td>
                  <td>{m.motivo}</td>
                  <td>{m.referencia}</td>
                </tr>
              ))}
              {datos?.items.length === 0 && (
                <tr>
                  <td colSpan={7} className="vacio">
                    No hay movimientos.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Paginacion datos={datos} onCambiar={irAPagina} />

      {operacion && (
        <FormMovimiento
          tipo={operacion}
          productoInicial={producto}
          onCerrar={() => setOperacion(null)}
          onGuardado={(texto) => {
            setOperacion(null)
            setMensaje(texto)
            recargar()
          }}
        />
      )}
    </>
  )
}

function FormMovimiento({ tipo, productoInicial, onCerrar, onGuardado }) {
  const [producto, setProducto] = useState(productoInicial)
  const [cantidad, setCantidad] = useState('')
  const [motivo, setMotivo] = useState('')
  const [referencia, setReferencia] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const esAjuste = tipo === 'ajuste'

  async function guardar(e) {
    e.preventDefault()
    if (!producto) return setError('Selecciona un producto.')
    setGuardando(true)
    setError('')
    try {
      let mov
      if (esAjuste) {
        mov = await stockApi.ajuste({ productoId: producto.id, stockContado: Number(cantidad), motivo })
      } else {
        const datos = {
          productoId: producto.id,
          cantidad: Number(cantidad),
          motivo: motivo || null,
          referencia: referencia || null,
        }
        mov = tipo === 'entrada' ? await stockApi.entrada(datos) : await stockApi.salida(datos)
      }
      onGuardado(`${TIPOS[tipo].exito}. Stock actual de ${producto.codigo}: ${formatoNumero(mov.stockResultante)}.`)
    } catch (err) {
      setError(err.message)
      setGuardando(false)
    }
  }

  return (
    <Modal titulo={TIPOS[tipo].titulo} onCerrar={onCerrar}>
      <form onSubmit={guardar}>
        <Alerta>{error}</Alerta>
        <Campo etiqueta="Producto *">
          {producto ? (
            <div className="filtro-seleccionado">
              {producto.codigo} — {producto.descripcion} · stock: {formatoNumero(producto.stockActual)}
              <button type="button" className="btn-cerrar" onClick={() => setProducto(null)}>
                ×
              </button>
            </div>
          ) : (
            <Buscador
              autoFocus
              placeholder="Buscar producto…"
              fnBuscar={(t) => productosApi.listar({ buscar: t, tamanoPagina: 10 })}
              renderItem={(p) => `${p.codigo} — ${p.descripcion} (stock: ${formatoNumero(p.stockActual)})`}
              onSeleccionar={setProducto}
            />
          )}
        </Campo>
        <Campo
          etiqueta={esAjuste ? 'Stock contado (físico) *' : 'Cantidad *'}
          ayuda={esAjuste ? 'El stock del sistema quedará igual a este valor.' : null}
        >
          <input
            type="number"
            min={esAjuste ? '0' : '0.001'}
            step="0.001"
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
            required
          />
        </Campo>
        <Campo etiqueta={esAjuste ? 'Motivo *' : 'Motivo'}>
          <input
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            maxLength={250}
            required={esAjuste}
            placeholder={tipo === 'entrada' ? 'Ej.: Compra a proveedor' : tipo === 'salida' ? 'Ej.: Rotura' : 'Ej.: Inventario mensual'}
          />
        </Campo>
        {!esAjuste && (
          <Campo etiqueta="Referencia">
            <input
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
              maxLength={100}
              placeholder="Ej.: Factura proveedor 001-001-0000123"
            />
          </Campo>
        )}
        <div className="modal-pie">
          <button type="button" className="btn" onClick={onCerrar}>
            Cancelar
          </button>
          <button className="btn btn-primario" disabled={guardando}>
            {guardando ? 'Guardando…' : TIPOS[tipo].boton}
          </button>
        </div>
      </form>
    </Modal>
  )
}
