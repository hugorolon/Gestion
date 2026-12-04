import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { clientesApi, facturasApi } from '../api/servicios'
import Buscador from '../components/Buscador'
import { Alerta, Cargando, Estado, Paginacion } from '../components/Comunes'
import { formatoFecha, formatoNumero } from '../utils/formato'
import { useListado } from '../utils/useListado'

export default function Facturas() {
  const navigate = useNavigate()
  const [cliente, setCliente] = useState(null)
  const { datos, cargando, error, filtros, filtrar, irAPagina } = useListado(facturasApi.listar, {
    clienteId: '',
    desde: '',
    hasta: '',
  })

  return (
    <>
      <div className="cabecera">
        <h1>Facturas</h1>
        <Link to="/facturas/nueva" className="btn btn-primario">
          + Nueva factura
        </Link>
      </div>

      <div className="filtros">
        {cliente ? (
          <div className="filtro-seleccionado">
            {cliente.razonSocial}
            <button
              className="btn-cerrar"
              onClick={() => {
                setCliente(null)
                filtrar({ clienteId: '' })
              }}
            >
              ×
            </button>
          </div>
        ) : (
          <Buscador
            placeholder="Filtrar por cliente…"
            fnBuscar={(t) => clientesApi.listar({ buscar: t, tamanoPagina: 10, incluirInactivos: true })}
            renderItem={(c) => `${c.razonSocial} — ${c.numeroDocumento}`}
            onSeleccionar={(c) => {
              setCliente(c)
              filtrar({ clienteId: c.id })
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

      {cargando && !datos ? (
        <Cargando />
      ) : (
        <div className="tabla-contenedor">
          <table className="tabla-clic">
            <thead>
              <tr>
                <th>Número</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Estado</th>
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {datos?.items.map((f) => (
                <tr key={f.id} onClick={() => navigate(`/facturas/${f.id}`)}>
                  <td className="mono">{f.numeroComprobante}</td>
                  <td>{formatoFecha(f.fecha)}</td>
                  <td>{f.clienteRazonSocial}</td>
                  <td>
                    <Estado valor={f.estado} />
                  </td>
                  <td className="num">{formatoNumero(f.total)}</td>
                </tr>
              ))}
              {datos?.items.length === 0 && (
                <tr>
                  <td colSpan={5} className="vacio">
                    No hay facturas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Paginacion datos={datos} onCambiar={irAPagina} />
    </>
  )
}
