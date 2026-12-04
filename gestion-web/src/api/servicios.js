// Un objeto por módulo del backend. Cada función corresponde a un endpoint de Gestion.Api.
import { api } from './client'

export const authApi = {
  login: (nombreUsuario, password) => api.post('/api/auth/login', { nombreUsuario, password }),
  registrar: (datos) => api.post('/api/auth/usuarios', datos),
  listarUsuarios: () => api.get('/api/auth/usuarios'),
}

export const clientesApi = {
  listar: (params) => api.get('/api/clientes', params),
  obtener: (id) => api.get(`/api/clientes/${id}`),
  crear: (datos) => api.post('/api/clientes', datos),
  actualizar: (id, datos) => api.put(`/api/clientes/${id}`, datos),
  desactivar: (id) => api.delete(`/api/clientes/${id}`),
}

export const productosApi = {
  listar: (params) => api.get('/api/productos', params),
  obtener: (id) => api.get(`/api/productos/${id}`),
  crear: (datos) => api.post('/api/productos', datos),
  actualizar: (id, datos) => api.put(`/api/productos/${id}`, datos),
  desactivar: (id) => api.delete(`/api/productos/${id}`),
}

export const stockApi = {
  entrada: (datos) => api.post('/api/stock/entradas', datos),
  salida: (datos) => api.post('/api/stock/salidas', datos),
  ajuste: (datos) => api.post('/api/stock/ajustes', datos),
  movimientos: (params) => api.get('/api/stock/movimientos', params),
}

export const facturasApi = {
  listar: (params) => api.get('/api/facturas', params),
  obtener: (id) => api.get(`/api/facturas/${id}`),
  crear: (datos) => api.post('/api/facturas', datos),
  anular: (id, motivo) => api.post(`/api/facturas/${id}/anular`, { motivo }),
}
