import { useEffect, useState } from 'react'
import { productosApi } from '../api/servicios'
import { Alerta, Campo, Cargando, Modal, Paginacion } from '../components/Comunes'
import { ROLES, useAuth } from '../context/AuthContext'
import { formatoNumero } from '../utils/formato'
import { useDebounce, useListado } from '../utils/useListado'

export default function Productos() {
  const { tieneRol } = useAuth()
  const puedeEditar = tieneRol(ROLES.Admin, ROLES.Deposito)
  const puedeDesactivar = tieneRol(ROLES.Admin)

  const [buscar, setBuscar] = useState('')
  const buscarRetrasado = useDebounce(buscar)
  const { datos, cargando, error, filtros, filtrar, irAPagina, recargar } = useListado(productosApi.listar, {
    buscar: '',
    soloBajoMinimo: false,
  })
  const [editando, setEditando] = useState(null)
  const [mensaje, setMensaje] = useState('')

  useEffect(() => {
    filtrar({ buscar: buscarRetrasado })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buscarRetrasado])

  async function desactivar(p) {
    if (!confirm(`¿Desactivar el producto ${p.codigo} - ${p.descripcion}?`)) return
    try {
      await productosApi.desactivar(p.id)
      setMensaje('Producto desactivado.')
      recargar()
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <>
      <div className="cabecera">
        <h1>Productos</h1>
        {puedeEditar && (
          <button className="btn btn-primario" onClick={() => setEditando('nuevo')}>
            + Nuevo producto
          </button>
        )}
      </div>

      <div className="filtros">
        <input placeholder="Buscar por código o descripción…" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
        <label className="check">
          <input
            type="checkbox"
            checked={filtros.soloBajoMinimo}
            onChange={(e) => filtrar({ soloBajoMinimo: e.target.checked })}
          />
          Solo bajo stock mínimo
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
                <th>Código</th>
                <th>Descripción</th>
                <th className="num">Precio (sin IVA)</th>
                <th className="num">IVA %</th>
                <th className="num">Stock</th>
                <th className="num">Mínimo</th>
                {puedeEditar && <th></th>}
              </tr>
            </thead>
            <tbody>
              {datos?.items.map((p) => (
                <tr key={p.id}>
                  <td>{p.codigo}</td>
                  <td>{p.descripcion}</td>
                  <td className="num">{formatoNumero(p.precioVenta)}</td>
                  <td className="num">{formatoNumero(p.porcentajeIva)}</td>
                  <td className="num">
                    <span className={p.bajoMinimo ? 'stock-bajo' : ''}>{formatoNumero(p.stockActual)}</span>
                  </td>
                  <td className="num">{formatoNumero(p.stockMinimo)}</td>
                  {puedeEditar && (
                    <td className="acciones">
                      <button className="btn btn-chico" onClick={() => setEditando(p)}>
                        Editar
                      </button>
                      {puedeDesactivar && (
                        <button className="btn btn-chico btn-peligro" onClick={() => desactivar(p)}>
                          Desactivar
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
              {datos?.items.length === 0 && (
                <tr>
                  <td colSpan={7} className="vacio">
                    No hay productos.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Paginacion datos={datos} onCambiar={irAPagina} />

      {editando && (
        <FormProducto
          producto={editando === 'nuevo' ? null : editando}
          onCerrar={() => setEditando(null)}
          onGuardado={(texto) => {
            setEditando(null)
            setMensaje(texto)
            recargar()
          }}
        />
      )}
    </>
  )
}

function FormProducto({ producto, onCerrar, onGuardado }) {
  const esNuevo = !producto
  const [form, setForm] = useState(() => ({
    codigo: producto?.codigo ?? '',
    descripcion: producto?.descripcion ?? '',
    precioVenta: producto?.precioVenta ?? '',
    porcentajeIva: producto?.porcentajeIva ?? 10,
    stockInicial: 0,
    stockMinimo: producto?.stockMinimo ?? 0,
  }))
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function guardar(e) {
    e.preventDefault()
    setGuardando(true)
    setError('')
    const datos = {
      codigo: form.codigo,
      descripcion: form.descripcion,
      precioVenta: Number(form.precioVenta),
      porcentajeIva: Number(form.porcentajeIva),
      stockMinimo: Number(form.stockMinimo),
    }
    try {
      if (esNuevo) await productosApi.crear({ ...datos, stockInicial: Number(form.stockInicial) })
      else await productosApi.actualizar(producto.id, datos)
      onGuardado(esNuevo ? 'Producto creado.' : 'Producto actualizado.')
    } catch (err) {
      setError(err.message)
      setGuardando(false)
    }
  }

  return (
    <Modal titulo={esNuevo ? 'Nuevo producto' : 'Editar producto'} onCerrar={onCerrar}>
      <form onSubmit={guardar}>
        <Alerta>{error}</Alerta>
        <div className="fila-2">
          <Campo etiqueta="Código *">
            <input name="codigo" value={form.codigo} onChange={cambiar} maxLength={50} required autoFocus />
          </Campo>
          <Campo etiqueta="IVA %">
            <input name="porcentajeIva" type="number" min="0" max="100" step="0.01" value={form.porcentajeIva} onChange={cambiar} required />
          </Campo>
        </div>
        <Campo etiqueta="Descripción *">
          <input name="descripcion" value={form.descripcion} onChange={cambiar} maxLength={200} required />
        </Campo>
        <div className="fila-2">
          <Campo etiqueta="Precio de venta (sin IVA) *">
            <input name="precioVenta" type="number" min="0" step="0.01" value={form.precioVenta} onChange={cambiar} required />
          </Campo>
          <Campo etiqueta="Stock mínimo">
            <input name="stockMinimo" type="number" min="0" step="0.001" value={form.stockMinimo} onChange={cambiar} />
          </Campo>
        </div>
        {esNuevo ? (
          <Campo etiqueta="Stock inicial" ayuda="Queda registrado como un movimiento de entrada.">
            <input name="stockInicial" type="number" min="0" step="0.001" value={form.stockInicial} onChange={cambiar} />
          </Campo>
        ) : (
          <p className="nota">El stock se modifica desde la pantalla Stock (entradas, salidas y ajustes).</p>
        )}
        <div className="modal-pie">
          <button type="button" className="btn" onClick={onCerrar}>
            Cancelar
          </button>
          <button className="btn btn-primario" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
