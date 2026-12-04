import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { facturasApi } from '../api/servicios'
import { Alerta, Campo, Cargando, Estado, Modal } from '../components/Comunes'
import { ROLES, useAuth } from '../context/AuthContext'
import { formatoFechaHora, formatoNumero } from '../utils/formato'

export default function FacturaDetalle() {
  const { id } = useParams()
  const location = useLocation()
  const { tieneRol } = useAuth()
  const [factura, setFactura] = useState(null)
  const [error, setError] = useState('')
  const [anulando, setAnulando] = useState(false)
  const [mensaje, setMensaje] = useState(location.state?.recienCreada ? 'Factura emitida correctamente.' : '')

  useEffect(() => {
    facturasApi.obtener(id).then(setFactura).catch((err) => setError(err.message))
  }, [id])

  if (error) return <Alerta>{error}</Alerta>
  if (!factura) return <Cargando />

  const anulada = factura.estado === 'Anulada'

  return (
    <>
      <div className="cabecera no-imprimir">
        <h1>Factura {factura.numeroComprobante}</h1>
        <div className="botones">
          <Link to="/facturas" className="btn">
            Volver
          </Link>
          <button className="btn" onClick={() => window.print()}>
            Imprimir
          </button>
          {!anulada && tieneRol(ROLES.Admin) && (
            <button className="btn btn-peligro" onClick={() => setAnulando(true)}>
              Anular
            </button>
          )}
        </div>
      </div>

      <div className="no-imprimir">
        <Alerta tipo="exito">{mensaje}</Alerta>
      </div>

      <div className="tarjeta factura">
        <div className="factura-cabecera">
          <div>
            <div className="gris">Cliente</div>
            <div className="factura-cliente">{factura.clienteRazonSocial}</div>
            <div>Documento: {factura.clienteDocumento}</div>
          </div>
          <div className="derecha">
            <div className="mono factura-numero">{factura.numeroComprobante}</div>
            <div>{formatoFechaHora(factura.fecha)}</div>
            <Estado valor={factura.estado} />
          </div>
        </div>

        {anulada && (
          <Alerta tipo="aviso">
            Factura anulada. Motivo: {factura.motivoAnulacion}
          </Alerta>
        )}

        <div className="tabla-contenedor">
          <table>
            <thead>
              <tr>
                <th>Descripción</th>
                <th className="num">Cantidad</th>
                <th className="num">Precio unit.</th>
                <th className="num">IVA %</th>
                <th className="num">Subtotal</th>
                <th className="num">IVA</th>
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {factura.detalles.map((d, i) => (
                <tr key={i}>
                  <td>{d.descripcion}</td>
                  <td className="num">{formatoNumero(d.cantidad)}</td>
                  <td className="num">{formatoNumero(d.precioUnitario)}</td>
                  <td className="num">{formatoNumero(d.porcentajeIva)}</td>
                  <td className="num">{formatoNumero(d.subTotal)}</td>
                  <td className="num">{formatoNumero(d.montoIva)}</td>
                  <td className="num">{formatoNumero(d.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="totales">
          <div>
            <span>Subtotal</span>
            <strong>{formatoNumero(factura.subTotal)}</strong>
          </div>
          <div>
            <span>IVA</span>
            <strong>{formatoNumero(factura.totalIva)}</strong>
          </div>
          <div className="total-final">
            <span>Total</span>
            <strong>{formatoNumero(factura.total)}</strong>
          </div>
        </div>

        {factura.observacion && <p className="nota">Observación: {factura.observacion}</p>}
      </div>

      {anulando && (
        <ModalAnular
          factura={factura}
          onCerrar={() => setAnulando(false)}
          onAnulada={(f) => {
            setFactura(f)
            setAnulando(false)
            setMensaje('Factura anulada. El stock fue devuelto.')
          }}
        />
      )}
    </>
  )
}

function ModalAnular({ factura, onCerrar, onAnulada }) {
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  async function anular(e) {
    e.preventDefault()
    setGuardando(true)
    setError('')
    try {
      onAnulada(await facturasApi.anular(factura.id, motivo))
    } catch (err) {
      setError(err.message)
      setGuardando(false)
    }
  }

  return (
    <Modal titulo={`Anular factura ${factura.numeroComprobante}`} onCerrar={onCerrar}>
      <form onSubmit={anular}>
        <Alerta>{error}</Alerta>
        <p>Los productos de esta factura volverán al stock. Esta acción no se puede deshacer.</p>
        <Campo etiqueta="Motivo *">
          <input value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={250} required autoFocus />
        </Campo>
        <div className="modal-pie">
          <button type="button" className="btn" onClick={onCerrar}>
            Cancelar
          </button>
          <button className="btn btn-peligro" disabled={guardando}>
            {guardando ? 'Anulando…' : 'Anular factura'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
