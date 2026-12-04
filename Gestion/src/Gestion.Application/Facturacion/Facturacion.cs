using System.ComponentModel.DataAnnotations;
using Gestion.Application.Common;

namespace Gestion.Application.Facturacion;

public record FacturaDetalleDto(
    int ProductoId,
    string Descripcion,
    decimal Cantidad,
    decimal PrecioUnitario,
    decimal PorcentajeIva,
    decimal SubTotal,
    decimal MontoIva,
    decimal Total);

public record FacturaDto(
    int Id,
    string NumeroComprobante,
    DateTime Fecha,
    int ClienteId,
    string ClienteRazonSocial,
    string ClienteDocumento,
    string Estado,
    decimal SubTotal,
    decimal TotalIva,
    decimal Total,
    string? Observacion,
    string? MotivoAnulacion,
    IReadOnlyList<FacturaDetalleDto> Detalles);

/// <summary>Versión resumida para listados.</summary>
public record FacturaResumenDto(
    int Id,
    string NumeroComprobante,
    DateTime Fecha,
    string ClienteRazonSocial,
    string Estado,
    decimal Total);

public record CrearFacturaLineaDto(
    [Required] int ProductoId,
    [Range(0.001, double.MaxValue)] decimal Cantidad,
    // Opcional: si no se envía se usa el precio de venta del producto.
    [Range(0, double.MaxValue)] decimal? PrecioUnitario);

public record CrearFacturaDto(
    [Required] int ClienteId,
    [Required, MinLength(1)] List<CrearFacturaLineaDto> Lineas,
    [MaxLength(500)] string? Observacion);

public record AnularFacturaDto([Required, MaxLength(250)] string Motivo);

public interface IFacturaService
{
    Task<ResultadoPaginado<FacturaResumenDto>> ListarAsync(int? clienteId, DateTime? desde, DateTime? hasta, Paginacion paginacion, CancellationToken ct);
    Task<FacturaDto> ObtenerAsync(int id, CancellationToken ct);

    /// <summary>Emite la factura y descuenta el stock en una sola transacción.</summary>
    Task<FacturaDto> CrearAsync(CrearFacturaDto dto, CancellationToken ct);

    /// <summary>Anula la factura y devuelve el stock.</summary>
    Task<FacturaDto> AnularAsync(int id, AnularFacturaDto dto, CancellationToken ct);
}
