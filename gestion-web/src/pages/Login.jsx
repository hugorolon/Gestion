import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { authApi } from '../api/servicios'
import { Alerta, Campo } from '../components/Comunes'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { usuario, login } = useAuth()
  const navigate = useNavigate()
  const [modo, setModo] = useState('login') // 'login' | 'primerUsuario'
  const [form, setForm] = useState({ nombreUsuario: '', nombreCompleto: '', password: '' })
  const [error, setError] = useState('')
  const [exito, setExito] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (usuario) return <Navigate to="/" replace />

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function enviar(e) {
    e.preventDefault()
    setError('')
    setExito('')
    setEnviando(true)
    try {
      if (modo === 'login') {
        await login(form.nombreUsuario, form.password)
        navigate('/')
      } else {
        // Solo funciona si todavía no hay usuarios: el primero se crea como Admin.
        await authApi.registrar({ ...form, rol: 'Admin' })
        setExito('Administrador creado. Ya puedes ingresar.')
        setModo('login')
      }
    } catch (err) {
      setError(
        modo === 'primerUsuario' && err.status === 401
          ? 'Ya existen usuarios. Pide a un administrador que te cree una cuenta.'
          : err.message
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="login-fondo">
      <form className="login-caja" onSubmit={enviar}>
        <div className="login-marca">Gestión</div>
        <h1>{modo === 'login' ? 'Ingresar' : 'Crear administrador inicial'}</h1>

        <Alerta>{error}</Alerta>
        <Alerta tipo="exito">{exito}</Alerta>

        <Campo etiqueta="Usuario">
          <input name="nombreUsuario" value={form.nombreUsuario} onChange={cambiar} autoFocus required />
        </Campo>

        {modo === 'primerUsuario' && (
          <Campo etiqueta="Nombre completo">
            <input name="nombreCompleto" value={form.nombreCompleto} onChange={cambiar} required />
          </Campo>
        )}

        <Campo etiqueta="Contraseña" ayuda={modo === 'primerUsuario' ? 'Mínimo 8 caracteres' : null}>
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={cambiar}
            minLength={modo === 'primerUsuario' ? 8 : undefined}
            required
          />
        </Campo>

        <button className="btn btn-primario btn-bloque" disabled={enviando}>
          {enviando ? 'Procesando…' : modo === 'login' ? 'Ingresar' : 'Crear administrador'}
        </button>

        <button
          type="button"
          className="btn btn-link"
          onClick={() => {
            setModo(modo === 'login' ? 'primerUsuario' : 'login')
            setError('')
          }}
        >
          {modo === 'login' ? '¿Primera vez? Crear el administrador inicial' : 'Volver a ingresar'}
        </button>
      </form>
    </div>
  )
}
