import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import RutaProtegida from './components/RutaProtegida'
import { AuthProvider, ROLES } from './context/AuthContext'
import Clientes from './pages/Clientes'
import FacturaDetalle from './pages/FacturaDetalle'
import FacturaNueva from './pages/FacturaNueva'
import Facturas from './pages/Facturas'
import Inicio from './pages/Inicio'
import Login from './pages/Login'
import Productos from './pages/Productos'
import Stock from './pages/Stock'
import Usuarios from './pages/Usuarios'

const { Admin, Vendedor, Deposito } = ROLES

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<RutaProtegida />}>
            <Route element={<Layout />}>
              <Route path="/" element={<Inicio />} />
              <Route path="/productos" element={<Productos />} />

              <Route element={<RutaProtegida roles={[Admin, Vendedor]} />}>
                <Route path="/clientes" element={<Clientes />} />
                <Route path="/facturas" element={<Facturas />} />
                <Route path="/facturas/nueva" element={<FacturaNueva />} />
                <Route path="/facturas/:id" element={<FacturaDetalle />} />
              </Route>

              <Route element={<RutaProtegida roles={[Admin, Deposito]} />}>
                <Route path="/stock" element={<Stock />} />
              </Route>

              <Route element={<RutaProtegida roles={[Admin]} />}>
                <Route path="/usuarios" element={<Usuarios />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
