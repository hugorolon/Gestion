import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { guardarSesion, leerSesion, onSesionExpirada } from '../api/client'
import { authApi } from '../api/servicios'

const AuthContext = createContext(null)

export const ROLES = { Admin: 'Admin', Vendedor: 'Vendedor', Deposito: 'Deposito' }

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(() => leerSesion())

  const logout = useCallback(() => {
    guardarSesion(null)
    setSesion(null)
  }, [])

  useEffect(() => {
    onSesionExpirada(logout)
  }, [logout])

  const login = useCallback(async (nombreUsuario, password) => {
    const datos = await authApi.login(nombreUsuario, password)
    guardarSesion(datos)
    setSesion(datos)
  }, [])

  const valor = useMemo(() => {
    const usuario = sesion?.usuario ?? null
    return {
      usuario,
      login,
      logout,
      // tieneRol('Admin', 'Vendedor') → true si el usuario tiene alguno de esos roles
      tieneRol: (...roles) => !!usuario && roles.includes(usuario.rol),
    }
  }, [sesion, login, logout])

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
