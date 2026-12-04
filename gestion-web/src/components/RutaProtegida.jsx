import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Si no hay sesión → login. Si se indican roles y el usuario no tiene ninguno → inicio.
export default function RutaProtegida({ roles }) {
  const { usuario, tieneRol } = useAuth()

  if (!usuario) return <Navigate to="/login" replace />
  if (roles && !tieneRol(...roles)) return <Navigate to="/" replace />

  return <Outlet />
}
