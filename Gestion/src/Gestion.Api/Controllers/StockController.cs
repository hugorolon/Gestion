using Gestion.Application.Common;
using Gestion.Application.Stock;
using Gestion.Domain.Usuarios;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Gestion.Api.Controllers;

[ApiController]
[Route("api/stock")]
[Authorize(Roles = $"{Roles.Admin},{Roles.Deposito}")]
public class StockController(IStockService stock) : ControllerBase
{
    /// <summary>Ingreso de mercadería (compras, devoluciones de clientes, etc.).</summary>
    [HttpPost("entradas")]
    public Task<MovimientoStockDto> Entrada(MovimientoCantidadDto dto, CancellationToken ct)
        => stock.RegistrarEntradaAsync(dto, ct);

    /// <summary>Salida manual (roturas, consumo interno). Las ventas descuentan stock solas al facturar.</summary>
    [HttpPost("salidas")]
    public Task<MovimientoStockDto> Salida(MovimientoCantidadDto dto, CancellationToken ct)
        => stock.RegistrarSalidaAsync(dto, ct);

    /// <summary>Ajuste por inventario físico: fija el stock al valor contado.</summary>
    [HttpPost("ajustes")]
    public Task<MovimientoStockDto> Ajuste(AjusteStockDto dto, CancellationToken ct)
        => stock.AjustarAsync(dto, ct);

    /// <summary>Kardex: historial de movimientos, filtrable por producto y fechas (yyyy-MM-dd).</summary>
    [HttpGet("movimientos")]
    public Task<ResultadoPaginado<MovimientoStockDto>> Movimientos(
        [FromQuery] int? productoId, [FromQuery] DateTime? desde, [FromQuery] DateTime? hasta,
        [FromQuery] int pagina = 1, [FromQuery] int tamanoPagina = 50, CancellationToken ct = default)
        => stock.ListarMovimientosAsync(productoId, desde, hasta, new Paginacion(pagina, tamanoPagina), ct);
}
