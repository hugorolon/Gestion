using Gestion.Application.Common;
using Gestion.Application.Stock;
using Gestion.Domain.Usuarios;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Gestion.Api.Controllers;

[ApiController]
[Route("api/productos")]
[Authorize] // cualquier usuario autenticado puede consultar
public class ProductosController(IProductoService productos) : ControllerBase
{
    /// <summary>Lista productos. ?buscar= por código/descripción, ?soloBajoMinimo=true para alertas de reposición.</summary>
    [HttpGet]
    public Task<ResultadoPaginado<ProductoDto>> Listar(
        [FromQuery] string? buscar, [FromQuery] bool soloBajoMinimo,
        [FromQuery] int pagina = 1, [FromQuery] int tamanoPagina = 20, CancellationToken ct = default)
        => productos.ListarAsync(buscar, soloBajoMinimo, new Paginacion(pagina, tamanoPagina), ct);

    [HttpGet("{id:int}")]
    public Task<ProductoDto> Obtener(int id, CancellationToken ct) => productos.ObtenerAsync(id, ct);

    [HttpPost]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Deposito}")]
    public async Task<ActionResult<ProductoDto>> Crear(CrearProductoDto dto, CancellationToken ct)
    {
        var producto = await productos.CrearAsync(dto, ct);
        return CreatedAtAction(nameof(Obtener), new { id = producto.Id }, producto);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = $"{Roles.Admin},{Roles.Deposito}")]
    public Task<ProductoDto> Actualizar(int id, ActualizarProductoDto dto, CancellationToken ct)
        => productos.ActualizarAsync(id, dto, ct);

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Desactivar(int id, CancellationToken ct)
    {
        await productos.DesactivarAsync(id, ct);
        return NoContent();
    }
}
