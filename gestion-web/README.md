# gestion-web — Frontend React para Gestion.Api

Frontend en React + Vite para el backend **Gestion** (.NET 9 + PostgreSQL):
login, clientes, productos, stock, facturación y usuarios.

## Requisitos

- **Node.js 20.19 o superior** (o 22.12+). Verifica con `node --version`.
- El backend `Gestion.Api` corriendo en `http://localhost:5225`.

## Puesta en marcha

```bash
npm install
npm run dev
```

Abre **http://localhost:5173**.

La primera vez, usa **"¿Primera vez? Crear el administrador inicial"** en el login.
Solo funciona mientras no haya ningún usuario en la base. Después, los usuarios nuevos se crean desde la pantalla **Usuarios**.

### ¿Cómo se conecta con la API?

En desarrollo, Vite redirige todas las llamadas a `/api/...` hacia `http://localhost:5225`
(ver `vite.config.js`). Así no hace falta configurar CORS.
Si tu API corre en otro puerto, cambia `target` en `vite.config.js`.

## Estructura

```
src/
├── api/
│   ├── client.js          fetch + token JWT + manejo de errores de la API
│   └── servicios.js       una función por endpoint (clientesApi, productosApi, …)
├── context/
│   └── AuthContext.jsx    sesión del usuario, login/logout, roles
├── components/
│   ├── Layout.jsx         menú lateral (muestra opciones según el rol)
│   ├── RutaProtegida.jsx  bloquea pantallas sin login o sin el rol necesario
│   ├── Buscador.jsx       buscador con lista desplegable (clientes / productos)
│   └── Comunes.jsx        Modal, Alerta, Paginacion, Campo, Estado…
├── pages/
│   ├── Login.jsx
│   ├── Inicio.jsx         resumen del día y productos para reponer
│   ├── Clientes.jsx       CRUD
│   ├── Productos.jsx      CRUD (stock inicial al crear)
│   ├── Stock.jsx          entradas, salidas, ajustes y kardex
│   ├── Facturas.jsx       listado con filtros
│   ├── FacturaNueva.jsx   emisión con cálculo de IVA en pantalla
│   ├── FacturaDetalle.jsx detalle, imprimir y anular
│   └── Usuarios.jsx       alta de usuarios (solo Admin)
├── utils/
│   ├── formato.js         formato de números/fechas y cálculo de líneas
│   └── useListado.js      hook para listados paginados con filtros
├── App.jsx                rutas
├── main.jsx
└── index.css              estilos
```

## Permisos por rol

Son los mismos que en el backend. El menú oculta lo que el rol no puede usar, y la API rechaza igual cualquier acceso no permitido.

| Pantalla  | Admin | Vendedor | Depósito |
|-----------|:-----:|:--------:|:--------:|
| Clientes  | ✔ | ✔ | — |
| Productos | ✔ (editar y desactivar) | ver | ✔ (editar) |
| Stock     | ✔ | — | ✔ |
| Facturas  | ✔ (incl. anular) | ✔ | — |
| Usuarios  | ✔ | — | — |

## Producción

```bash
npm run build
```

Genera la carpeta `dist/` con archivos estáticos. Tienes dos opciones para servirla:

- **Mismo dominio que la API** (recomendado): copia el contenido de `dist/` a `src/Gestion.Api/wwwroot/`
  y agrega en `Program.cs`, antes de `app.MapControllers()`:
  `app.UseDefaultFiles(); app.UseStaticFiles();`, y después:
  `app.MapFallbackToFile("index.html");`
- **Dominio distinto** (Nginx, IIS, Netlify…): crea un archivo `.env` con `VITE_API_URL=https://tu-api.com`
  antes del build. Agrega el dominio del frontend en `Cors:Origenes` del `appsettings.json` de la API.
  Configura el servidor para que cualquier ruta devuelva `index.html`, porque es una SPA.
