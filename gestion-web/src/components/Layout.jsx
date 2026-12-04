import { NavLink, Outlet } from 'react-router-dom'
import { ROLES, useAuth } from '../context/AuthContext'

const { Admin, Vendedor, Deposito } = ROLES

// Mismo esquema de permisos que el backend.
const MENU = [
  { a: '/', texto: 'Inicio', roles: null },
  { a: '/clientes', texto: 'Clientes', roles: [Admin, Vendedor] },
  { a: '/productos', texto: 'Productos', roles: null },
  { a: '/stock', texto: 'Stock', roles: [Admin, Deposito] },
  { a: '/facturas', texto: 'Facturas', roles: [Admin, Vendedor] },
  { a: '/usuarios', texto: 'Usuarios', roles: [Admin] },
]

export default function Layout() {
  const { usuario, logout, tieneRol } = useAuth()

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="marca">Gestión</div>
        <nav>
          {MENU.filter((m) => !m.roles || tieneRol(...m.roles)).map((m) => (
            <NavLink key={m.a} to={m.a} end={m.a === '/'} className="nav-link">
              {m.texto}
            </NavLink>
          ))}
        </nav>
        <div className="usuario-box">
          <div className="usuario-nombre">{usuario.nombreCompleto}</div>
          <div className="usuario-rol">{usuario.rol}</div>
          <button className="btn btn-link" onClick={logout}>
            Cerrar sesión
          </button>
        </div>
      </aside>
      <main className="contenido">
        <Outlet />
      </main>
    </div>
  )
}
