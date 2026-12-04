# Gestion — Backend .NET 10 + PostgreSQL

API REST con tres módulos: **clientes**, **facturación** y **control de stock**, con autenticación JWT por roles.

## Estructura

```
Gestion.slnx
docker-compose.yml               PostgreSQL para desarrollo
src/
  Gestion.Domain/                Entidades y reglas de negocio (sin dependencias)
    Clientes/  Stock/  Facturacion/  Usuarios/
  Gestion.Application/           DTOs + interfaces de servicios (contratos)
  Gestion.Infrastructure/        EF Core + Npgsql: DbContext, configuraciones, servicios
  Gestion.Api/                   Controladores, JWT, manejo global de errores
    Gestion.Api.http             Flujo de prueba completo, listo para ejecutar
```

Dependencias: `Api → Application + Infrastructure`, `Infrastructure → Application + Domain`, `Application → Domain`.

## Puesta en marcha

Requisitos: **.NET 10 SDK** y PostgreSQL (local o con Docker).

```bash
# 1. Base de datos (si usas Docker; si ya tienes PostgreSQL, ajusta la cadena en appsettings.Development.json)
docker compose up -d

# 2. Restaurar paquetes y compilar
dotnet restore
dotnet build

# 3. Herramienta de migraciones (una sola vez por máquina)
dotnet tool install --global dotnet-ef

# 4. Crear la migración inicial
dotnet ef migrations add Inicial -p src/Gestion.Infrastructure -s src/Gestion.Api -o Persistencia/Migraciones

# 5. Ejecutar (en Development aplica las migraciones solo al iniciar)
dotnet run --project src/Gestion.Api
```

- Interfaz para probar: **http://localhost:5225/scalar**
- Documento OpenAPI: http://localhost:5225/openapi/v1.json
- Flujo completo de prueba: abre `src/Gestion.Api/Gestion.Api.http` y ejecuta las peticiones en orden
  (en VS Code con la extensión *REST Client*).

> Los paquetes NuGet usan versiones flotantes (`10.*`, `2.*`). Después del primer `dotnet restore`
> puedes fijarlas a la versión exacta que se resolvió (`dotnet list package`) para tener builds reproducibles.

## Primer usuario

`POST /api/auth/usuarios` funciona **sin login solo mientras la tabla de usuarios esté vacía**:
el primer usuario se crea siempre como `Admin`. Después, solo un Admin puede crear usuarios.

| Rol        | Clientes | Productos           | Stock (movimientos) | Facturas              |
|------------|----------|---------------------|---------------------|-----------------------|
| `Admin`    | ✔        | ✔ (incl. desactivar)| ✔                   | ✔ (incl. anular)      |
| `Vendedor` | ✔        | consultar           | —                   | emitir / consultar    |
| `Deposito` | —        | crear / editar      | ✔                   | —                     |

## Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/login` | Devuelve el token JWT |
| POST | `/api/auth/usuarios` | Registrar usuario |
| GET  | `/api/auth/usuarios` | Listar usuarios (Admin) |
| GET  | `/api/auth/yo` | Usuario autenticado |
| GET/POST | `/api/clientes` | Listar (`?buscar=&pagina=&tamanoPagina=`) / crear |
| GET/PUT/DELETE | `/api/clientes/{id}` | Obtener / editar / baja lógica |
| GET/POST | `/api/productos` | Listar (`?buscar=&soloBajoMinimo=true`) / crear con stock inicial |
| GET/PUT/DELETE | `/api/productos/{id}` | Obtener / editar / baja lógica |
| POST | `/api/stock/entradas` | Ingreso de mercadería |
| POST | `/api/stock/salidas` | Salida manual (roturas, consumo interno) |
| POST | `/api/stock/ajustes` | Ajuste por inventario físico |
| GET  | `/api/stock/movimientos` | Kardex (`?productoId=&desde=&hasta=`) |
| GET/POST | `/api/facturas` | Listar (`?clienteId=&desde=&hasta=`) / emitir |
| GET  | `/api/facturas/{id}` | Factura con detalle |
| POST | `/api/facturas/{id}/anular` | Anular y devolver stock (Admin) |

## Reglas de negocio incluidas

- **Emitir una factura** descuenta el stock de cada producto y registra los movimientos en una sola
  transacción: si falta stock en cualquier línea, no se guarda nada (respuesta 422).
- **Ventas simultáneas**: la tabla `productos` usa la columna de sistema `xmin` de PostgreSQL como token de
  concurrencia. Si dos ventas tocan el mismo producto a la vez, una recibe 409 y debe reintentar, en vez de dejar stock negativo.
- **Numeración**: secuencia de PostgreSQL `factura_numero_seq` + serie configurable (`Facturacion:Serie`) → `001-001-0000015`.
- **Anular** una factura devuelve los productos al stock y deja la factura con estado `Anulada` (nunca se borra).
- **El stock no se edita directamente**: solo cambia con movimientos (entrada, salida, ajuste o venta), así siempre hay historial.
- Los **precios no incluyen IVA**: el IVA se calcula por línea con el `porcentajeIva` de cada producto.
  Si en tu país los precios se cargan con IVA incluido, ajusta `FacturaDetalle.Crear` en el dominio.
- Clientes y productos usan **baja lógica** (`activo = false`) para no romper facturas históricas.
- Tablas y columnas en **snake_case** (`razon_social`, `factura_detalles`), cómodo para SQL directo.

## Errores

Todas las respuestas de error usan el formato estándar *ProblemDetails*:

| Código | Cuándo |
|---|---|
| 400 | Datos inválidos (validaciones de los DTO) |
| 401 | Sin token o login incorrecto |
| 403 | El rol no tiene permiso |
| 404 | No existe el recurso |
| 409 | Duplicado (documento/código) o conflicto de concurrencia |
| 422 | Regla de negocio (stock insuficiente, factura ya anulada, etc.) |

## Producción

- `Jwt:Clave` está vacía en `appsettings.json` a propósito: la app no arranca sin ella.
  Defínela como variable de entorno `Jwt__Clave` (mínimo 32 caracteres), igual que
  `ConnectionStrings__Default`.
- En producción las migraciones **no** se aplican solas. Genera un script revisable:
  `dotnet ef migrations script --idempotent -p src/Gestion.Infrastructure -s src/Gestion.Api -o migracion.sql`
- Configura los orígenes del frontend en `Cors:Origenes`.

## Cómo agregar un módulo nuevo (ej.: proveedores)

1. Entidad en `Domain/Proveedores/`.
2. DTOs + interfaz `IProveedorService` en `Application/Proveedores/`.
3. `DbSet` en `AppDbContext`, configuración en `Configuraciones.cs` y servicio en `Infrastructure/Servicios/`.
4. Registrar el servicio en `DependencyInjection.cs`.
5. Controlador en `Api/Controllers/`.
6. `dotnet ef migrations add AgregarProveedores -p src/Gestion.Infrastructure -s src/Gestion.Api -o Persistencia/Migraciones`
