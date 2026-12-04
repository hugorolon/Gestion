import { useEffect, useState } from 'react'
import { clientesApi } from '../api/servicios'
import { Alerta, Campo, Cargando, Estado, Modal, Paginacion } from '../components/Comunes'
import { useDebounce, useListado } from '../utils/useListado'

const VACIO = { razonSocial: '', numeroDocumento: '', email: '', telefono: '', direccion: '' }

export default function Clientes() {
  const [buscar, setBuscar] = useState('')
  const buscarRetrasado = useDebounce(buscar)
  const { datos, cargando, error, filtros, filtrar, irAPagina, recargar } = useListado(clientesApi.listar, {
    buscar: '',
    incluirInactivos: false,
  })
  const [editando, setEditando] = useState(null) // null | 'nuevo' | cliente
  const [mensaje, setMensaje] = useState('')

  useEffect(() => {
    filtrar({ buscar: buscarRetrasado })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buscarRetrasado])

  async function desactivar(cliente) {
    if (!confirm(`¿Desactivar a ${cliente.razonSocial}?`)) return
    try {
      await clientesApi.desactivar(cliente.id)
      setMensaje('Cliente desactivado.')
      recargar()
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <>
      <div className="cabecera">
        <h1>Clientes</h1>
        <button className="btn btn-primario" onClick={() => setEditando('nuevo')}>
          + Nuevo cliente
        </button>
      </div>

      <div className="filtros">
        <input placeholder="Buscar por nombre o documento…" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
        <label className="check">
          <input
            type="checkbox"
            checked={filtros.incluirInactivos}
            onChange={(e) => filtrar({ incluirInactivos: e.target.checked })}
          />
          Incluir inactivos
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
                <th>Razón social</th>
                <th>Documento</th>
                <th>Email</th>
                <th>Teléfono</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {datos?.items.map((c) => (
                <tr key={c.id}>
                  <td>{c.razonSocial}</td>
                  <td>{c.numeroDocumento}</td>
                  <td>{c.email}</td>
                  <td>{c.telefono}</td>
                  <td>
                    <Estado valor={c.activo ? 'Activo' : 'Inactivo'} />
                  </td>
                  <td className="acciones">
                    <button className="btn btn-chico" onClick={() => setEditando(c)}>
                      Editar
                    </button>
                    {c.activo && (
                      <button className="btn btn-chico btn-peligro" onClick={() => desactivar(c)}>
                        Desactivar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {datos?.items.length === 0 && (
                <tr>
                  <td colSpan={6} className="vacio">
                    No hay clientes.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Paginacion datos={datos} onCambiar={irAPagina} />

      {editando && (
        <FormCliente
          cliente={editando === 'nuevo' ? null : editando}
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

function FormCliente({ cliente, onCerrar, onGuardado }) {
  const [form, setForm] = useState(() =>
    cliente
      ? {
          razonSocial: cliente.razonSocial,
          numeroDocumento: cliente.numeroDocumento,
          email: cliente.email ?? '',
          telefono: cliente.telefono ?? '',
          direccion: cliente.direccion ?? '',
        }
      : VACIO
  )
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function guardar(e) {
    e.preventDefault()
    setGuardando(true)
    setError('')
    // Campos opcionales vacíos se envían como null.
    const datos = { ...form, email: form.email || null, telefono: form.telefono || null, direccion: form.direccion || null }
    try {
      if (cliente) await clientesApi.actualizar(cliente.id, datos)
      else await clientesApi.crear(datos)
      onGuardado(cliente ? 'Cliente actualizado.' : 'Cliente creado.')
    } catch (err) {
      setError(err.message)
      setGuardando(false)
    }
  }

  return (
    <Modal titulo={cliente ? 'Editar cliente' : 'Nuevo cliente'} onCerrar={onCerrar}>
      <form onSubmit={guardar}>
        <Alerta>{error}</Alerta>
        <Campo etiqueta="Razón social *">
          <input name="razonSocial" value={form.razonSocial} onChange={cambiar} maxLength={200} required autoFocus />
        </Campo>
        <Campo etiqueta="Documento (RUC / CI) *">
          <input name="numeroDocumento" value={form.numeroDocumento} onChange={cambiar} maxLength={30} required />
        </Campo>
        <div className="fila-2">
          <Campo etiqueta="Email">
            <input name="email" type="email" value={form.email} onChange={cambiar} maxLength={150} />
          </Campo>
          <Campo etiqueta="Teléfono">
            <input name="telefono" value={form.telefono} onChange={cambiar} maxLength={30} />
          </Campo>
        </div>
        <Campo etiqueta="Dirección">
          <input name="direccion" value={form.direccion} onChange={cambiar} maxLength={250} />
        </Campo>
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
