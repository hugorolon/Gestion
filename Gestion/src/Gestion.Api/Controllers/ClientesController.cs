using Gestion.Application.Clientes;
using Gestion.Application.Common;
using Gestion.Domain.Usuarios;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Gestion.Api.Controllers;

[ApiController]
[Route("api/clientes")]
[Authorize(Roles = $"{Roles.Admin},{Roles.Vendedor}")]
public class ClientesController(IClienteService clientes) : ControllerBase
{
    /// <summary>Lista clientes. Filtra por razón social o documento con ?buscar=</summary>
    [HttpGet]
    public Task<ResultadoPaginado<ClienteDto>> Listar(
        [FromQuery] string? buscar, [FromQuery] bool incluirInactivos,
        [FromQuery] int pagina = 1, [FromQuery] int tamanoPagina = 20, CancellationToken ct = default)
        => clientes.ListarAsync(buscar, incluirInactivos, new Paginacion(pagina, tamanoPagina), ct);

    [HttpGet("{id:int}")]
    public Task<ClienteDto> Obtener(int id, CancellationToken ct) => clientes.ObtenerAsync(id, ct);

    [HttpPost]
    public async Task<ActionResult<ClienteDto>> Crear(GuardarClienteDto dto, CancellationToken ct)
    {
        var cliente = await clientes.CrearAsync(dto, ct);
        return CreatedAtAction(nameof(Obtener), new { id = cliente.Id }, cliente);
    }

    [HttpPut("{id:int}")]
    public Task<ClienteDto> Actualizar(int id, GuardarClienteDto dto, CancellationToken ct)
        => clientes.ActualizarAsync(id, dto, ct);

    /// <summary>Baja lógica (el cliente queda inactivo, no se borra).</summary>
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Desactivar(int id, CancellationToken ct)
    {
        await clientes.DesactivarAsync(id, ct);
        return NoContent();
    }
}
