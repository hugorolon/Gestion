import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { facturasApi, productosApi } from '../api/servicios'
import { Estado } from '../components/Comunes'
import { ROLES, useAuth } from '../context/AuthContext'
import { formatoFecha, formatoNumero } from '../utils/formato'

const hoy = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function Inicio() {
  const { usuario, tieneRol } = useAuth()
  const veFacturas = tieneRol(ROLES.Admin, ROLES.Vendedor)
  const [bajoMinimo, setBajoMinimo] = useState(null)
  const [facturasHoy, setFacturasHoy] = useState(null)
  const [ultimas, setUltimas] = useState(null)

  useEffect(() => {
    productosApi.listar({ soloBajoMinimo: true, tamanoPagina: 5 }).then(setBajoMinimo).catch(() => {})
    if (veFacturas) {
      facturasApi.listar({ desde: hoy(), hasta: hoy(), tamanoPagina: 200 }).then(setFacturasHoy).catch(() => {})
      facturasApi.listar({ tamanoPagina: 5 }).then(setUltimas).catch(() => {})
    }
  }, [veFacturas])

  const emitidasHoy = facturasHoy?.items.filter((f) => f.estado === 'Emitida') ?? []
  const totalHoy = emitidasHoy.reduce((s, f) => s + f.total, 0)

  return (
    <>
      <div className="cabecera">
        <h1>Hola, {usuario.nombreCompleto.split(' ')[0]}</h1>
      </div>

      <div className="indicadores">
        {veFacturas && (
          <>
            <div className="indicador">
              <span>Facturas de hoy</span>
              <strong>{facturasHoy ? emitidasHoy.length : '…'}</strong>
            </div>
            <div className="indicador">
              <span>Vendido hoy</span>
              <strong>{facturasHoy ? formatoNumero(totalHoy) : '…'}</strong>
            </div>
          </>
        )}
        <div className={`indicador ${bajoMinimo?.total ? 'indicador-alerta' : ''}`}>
          <span>Productos bajo mínimo</span>
          <strong>{bajoMinimo ? bajoMinimo.total : '…'}</strong>
        </div>
      </div>

      <div className="paneles">
        {veFacturas && (
          <div className="tarjeta">
            <div className="tarjeta-titulo">
              <h2>Últimas facturas</h2>
              <Link to="/facturas/nueva" className="btn btn-primario btn-chico">
                + Nueva
              </Link>
            </div>
            <table className="tabla-compacta">
              <tbody>
                {ultimas?.items.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <Link to={`/facturas/${f.id}`} className="mono">
                        {f.numeroComprobante}
                      </Link>
                    </td>
                    <td>{f.clienteRazonSocial}</td>
                    <td>{formatoFecha(f.fecha)}</td>
                    <td>
                      <Estado valor={f.estado} />
                    </td>
                    <td className="num">{formatoNumero(f.total)}</td>
                  </tr>
                ))}
                {ultimas?.items.length === 0 && (
                  <tr>
                    <td className="vacio">Todavía no hay facturas.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="tarjeta">
          <div className="tarjeta-titulo">
            <h2>Reponer stock</h2>
            <Link to="/productos" className="btn btn-chico">
              Ver productos
            </Link>
          </div>
          <table className="tabla-compacta">
            <tbody>
              {bajoMinimo?.items.map((p) => (
                <tr key={p.id}>
                  <td>{p.codigo}</td>
                  <td>{p.descripcion}</td>
                  <td className="num">
                    <span className="stock-bajo">{formatoNumero(p.stockActual)}</span> / mín.{' '}
                    {formatoNumero(p.stockMinimo)}
                  </td>
                </tr>
              ))}
              {bajoMinimo?.items.length === 0 && (
                <tr>
                  <td className="vacio">Todo el stock está sobre el mínimo.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
