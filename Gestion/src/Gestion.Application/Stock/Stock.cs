using System.ComponentModel.DataAnnotations;
using Gestion.Application.Common;

namespace Gestion.Application.Stock;

// ---------- Productos ----------

public record ProductoDto(
    int Id,
    string Codigo,
    string Descripcion,
    decimal PrecioVenta,
    decimal PorcentajeIva,
    decimal StockActual,
    decimal StockMinimo,
    bool BajoMinimo,
    bool Activo);

public record CrearProductoDto(
    [Required, MaxLength(50)] string Codigo,
    [Required, MaxLength(200)] string Descripcion,
    [Range(0, double.MaxValue)] decimal PrecioVenta,
    [Range(0, 100)] decimal PorcentajeIva,
    [Range(0, double.MaxValue)] decimal StockInicial,
    [Range(0, double.MaxValue)] decimal StockMinimo);

/// <summary>El stock no se edita aquí: se modifica solo con movimientos (entrada, salida, ajuste).</summary>
public record ActualizarProductoDto(
    [Required, MaxLength(50)] string Codigo,
    [Required, MaxLength(200)] string Descripcion,
    [Range(0, double.MaxValue)] decimal PrecioVenta,
    [Range(0, 100)] decimal PorcentajeIva,
    [Range(0, double.MaxValue)] decimal StockMinimo);

public interface IProductoService
{
    Task<ResultadoPaginado<ProductoDto>> ListarAsync(string? buscar, bool soloBajoMinimo, Paginacion paginacion, CancellationToken ct);
    Task<ProductoDto> ObtenerAsync(int id, CancellationToken ct);
    Task<ProductoDto> CrearAsync(CrearProductoDto dto, CancellationToken ct);
    Task<ProductoDto> ActualizarAsync(int id, ActualizarProductoDto dto, CancellationToken ct);
    Task DesactivarAsync(int id, CancellationToken ct);
}

// ---------- Movimientos de stock ----------

public record MovimientoStockDto(
    int Id,
    int ProductoId,
    string ProductoCodigo,
    string Tipo,
    decimal Cantidad,
    decimal StockResultante,
    string? Motivo,
    string? Referencia,
    DateTime Fecha);

public record MovimientoCantidadDto(
    [Required] int ProductoId,
    [Range(0.001, double.MaxValue)] decimal Cantidad,
    [MaxLength(250)] string? Motivo,
    [MaxLength(100)] string? Referencia);

public record AjusteStockDto(
    [Required] int ProductoId,
    [Range(0, double.MaxValue)] decimal StockContado,
    [Required, MaxLength(250)] string Motivo);

public interface IStockService
{
    Task<MovimientoStockDto> RegistrarEntradaAsync(MovimientoCantidadDto dto, CancellationToken ct);
    Task<MovimientoStockDto> RegistrarSalidaAsync(MovimientoCantidadDto dto, CancellationToken ct);
    Task<MovimientoStockDto> AjustarAsync(AjusteStockDto dto, CancellationToken ct);
    Task<ResultadoPaginado<MovimientoStockDto>> ListarMovimientosAsync(int? productoId, DateTime? desde, DateTime? hasta, Paginacion paginacion, CancellationToken ct);
}
