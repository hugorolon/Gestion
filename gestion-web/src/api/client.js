// Cliente HTTP mínimo sobre fetch: agrega el token JWT y convierte los errores
// de la API (ProblemDetails) en mensajes legibles.

const API_URL = import.meta.env.VITE_API_URL ?? ''
const CLAVE_SESION = 'gestion.sesion'

export function leerSesion() {
  try {
    const sesion = JSON.parse(localStorage.getItem(CLAVE_SESION))
    if (!sesion?.accessToken) return null
    if (new Date(sesion.expiraEn) <= new Date()) {
      localStorage.removeItem(CLAVE_SESION)
      return null
    }
    return sesion
  } catch {
    return null
  }
}

export function guardarSesion(sesion) {
  if (sesion) localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion))
  else localStorage.removeItem(CLAVE_SESION)
}

// Se llama cuando la API responde 401 (token vencido o inválido).
let alExpirarSesion = () => {}
export function onSesionExpirada(fn) {
  alExpirarSesion = fn
}

export class ApiError extends Error {
  constructor(mensaje, status, errores) {
    super(mensaje)
    this.status = status
    this.errores = errores // errores de validación por campo: { Campo: ['msg'] }
  }
}

async function request(metodo, ruta, { body, params } = {}) {
  let url = `${API_URL}${ruta}`
  if (params) {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') query.append(k, v)
    })
    const qs = query.toString()
    if (qs) url += `?${qs}`
  }

  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const sesion = leerSesion()
  if (sesion) headers.Authorization = `Bearer ${sesion.accessToken}`

  let respuesta
  try {
    respuesta = await fetch(url, {
      method: metodo,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. ¿Está corriendo la API?', 0)
  }

  if (respuesta.status === 204) return null

  const texto = await respuesta.text()
  const datos = texto ? JSON.parse(texto) : null

  if (!respuesta.ok) {
    if (respuesta.status === 401 && sesion && ruta !== '/api/auth/login') {
      alExpirarSesion()
    }
    throw new ApiError(mensajeDeError(respuesta.status, datos), respuesta.status, datos?.errors)
  }

  return datos
}

function mensajeDeError(status, datos) {
  if (datos?.errors) {
    // Error de validación (400): juntamos los mensajes de cada campo.
    return Object.values(datos.errors).flat().join(' ')
  }
  if (datos?.detail) return datos.detail
  if (datos?.title) return datos.title
  if (status === 403) return 'No tienes permiso para realizar esta acción.'
  if (status === 401) return 'Sesión vencida. Ingresa de nuevo.'
  return `Error inesperado (${status}).`
}

export const api = {
  get: (ruta, params) => request('GET', ruta, { params }),
  post: (ruta, body) => request('POST', ruta, { body }),
  put: (ruta, body) => request('PUT', ruta, { body }),
  delete: (ruta) => request('DELETE', ruta),
}
