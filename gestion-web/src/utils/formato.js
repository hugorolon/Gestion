const numero = new Intl.NumberFormat('es', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
const fecha = new Intl.DateTimeFormat('es', { dateStyle: 'short' })
const fechaHora = new Intl.DateTimeFormat('es', { dateStyle: 'short', timeStyle: 'short' })

export const formatoNumero = (n) => (n === null || n === undefined ? '' : numero.format(n))
export const formatoFecha = (f) => (f ? fecha.format(new Date(f)) : '')
export const formatoFechaHora = (f) => (f ? fechaHora.format(new Date(f)) : '')

// Mismo cálculo que el backend (FacturaDetalle.Crear): precios sin IVA, redondeo a 2 decimales.
export const redondear2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100

export function calcularLinea(cantidad, precio, porcentajeIva) {
  const subTotal = redondear2((Number(cantidad) || 0) * (Number(precio) || 0))
  const iva = redondear2((subTotal * (Number(porcentajeIva) || 0)) / 100)
  return { subTotal, iva, total: subTotal + iva }
}
