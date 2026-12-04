using Gestion.Application.Common;
using Gestion.Application.Facturacion;
using Gestion.Domain.Usuarios;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Gestion.Api.Controllers;

[ApiController]
[Route("api/facturas")]
[Authorize(Roles = $"{Roles.Admin},{Roles.Vendedor}")]
public class FacturasController(IFacturaService facturas) : ControllerBase
{
    [HttpGet]
    public Task<ResultadoPaginado<FacturaResumenDto>> Listar(
        [FromQuery] int? clienteId, [FromQuery] DateTime? desde, [FromQuery] DateTime? hasta,
        [FromQuery] int pagina = 1, [FromQuery] int tamanoPagina = 20, CancellationToken ct = default)
        => facturas.ListarAsync(clienteId, desde, hasta, new Paginacion(pagina, tamanoPagina), ct);

    [HttpGet("{id:int}")]
    public Task<FacturaDto> Obtener(int id, CancellationToken ct) => facturas.ObtenerAsync(id, ct);

    /// <summary>Emite una factura y descuenta el stock (todo o nada).</summary>
    [HttpPost]
    public async Task<ActionResult<FacturaDto>> Crear(CrearFacturaDto dto, CancellationToken ct)
    {
        var factura = await facturas.CrearAsync(dto, ct);
        return CreatedAtAction(nameof(Obtener), new { id = factura.Id }, factura);
    }

    /// <summary>Anula la factura y devuelve los productos al stock.</summary>
    [HttpPost("{id:int}/anular")]
    [Authorize(Roles = Roles.Admin)]
    public Task<FacturaDto> Anular(int id, AnularFacturaDto dto, CancellationToken ct)
        => facturas.AnularAsync(id, dto, ct);
}
