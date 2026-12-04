import { useEffect, useState } from 'react'
import { authApi } from '../api/servicios'
import { Alerta, Campo, Cargando, Estado, Modal } from '../components/Comunes'
import { ROLES } from '../context/AuthContext'

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState(null)
  const [error, setError] = useState('')
  const [creando, setCreando] = useState(false)
  const [mensaje, setMensaje] = useState('')

  const cargar = () => authApi.listarUsuarios().then(setUsuarios).catch((err) => setError(err.message))
  useEffect(() => {
    cargar()
  }, [])

  return (
    <>
      <div className="cabecera">
        <h1>Usuarios</h1>
        <button className="btn btn-primario" onClick={() => setCreando(true)}>
          + Nuevo usuario
        </button>
      </div>

      <Alerta>{error}</Alerta>
      <Alerta tipo="exito">{mensaje}</Alerta>

      {!usuarios ? (
        <Cargando />
      ) : (
        <div className="tabla-contenedor">
          <table>
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Nombre</th>
                <th>Rol</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id}>
                  <td>{u.nombreUsuario}</td>
                  <td>{u.nombreCompleto}</td>
                  <td>{u.rol}</td>
                  <td>
                    <Estado valor={u.activo ? 'Activo' : 'Inactivo'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {creando && (
        <FormUsuario
          onCerrar={() => setCreando(false)}
          onGuardado={() => {
            setCreando(false)
            setMensaje('Usuario creado.')
            cargar()
          }}
        />
      )}
    </>
  )
}

function FormUsuario({ onCerrar, onGuardado }) {
  const [form, setForm] = useState({ nombreUsuario: '', nombreCompleto: '', password: '', rol: ROLES.Vendedor })
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function guardar(e) {
    e.preventDefault()
    setGuardando(true)
    setError('')
    try {
      await authApi.registrar(form)
      onGuardado()
    } catch (err) {
      setError(err.message)
      setGuardando(false)
    }
  }

  return (
    <Modal titulo="Nuevo usuario" onCerrar={onCerrar}>
      <form onSubmit={guardar}>
        <Alerta>{error}</Alerta>
        <Campo etiqueta="Usuario *">
          <input name="nombreUsuario" value={form.nombreUsuario} onChange={cambiar} maxLength={50} required autoFocus />
        </Campo>
        <Campo etiqueta="Nombre completo *">
          <input name="nombreCompleto" value={form.nombreCompleto} onChange={cambiar} maxLength={150} required />
        </Campo>
        <div className="fila-2">
          <Campo etiqueta="Contraseña *" ayuda="Mínimo 8 caracteres">
            <input name="password" type="password" value={form.password} onChange={cambiar} minLength={8} required />
          </Campo>
          <Campo etiqueta="Rol *">
            <select name="rol" value={form.rol} onChange={cambiar}>
              <option value={ROLES.Admin}>Admin</option>
              <option value={ROLES.Vendedor}>Vendedor</option>
              <option value={ROLES.Deposito}>Depósito</option>
            </select>
          </Campo>
        </div>
        <div className="modal-pie">
          <button type="button" className="btn" onClick={onCerrar}>
            Cancelar
          </button>
          <button className="btn btn-primario" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Crear usuario'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
