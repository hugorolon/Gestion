using Gestion.Application.Common;
using Gestion.Application.Stock;
using Gestion.Domain.Common;
using Gestion.Domain.Stock;
using Gestion.Infrastructure.Persistencia;
using Microsoft.EntityFrameworkCore;

namespace Gestion.Infrastructure.Servicios;

public class StockService(AppDbContext db) : IStockService
{
    public async Task<MovimientoStockDto> RegistrarEntradaAsync(MovimientoCantidadDto dto, CancellationToken ct)
    {
        var producto = await ObtenerProductoActivoAsync(dto.ProductoId, ct);
        var movimiento = producto.RegistrarEntrada(dto.Cantidad, dto.Motivo, dto.Referencia);
        await db.SaveChangesAsync(ct);
        return AMapear(movimiento, producto.Codigo);
    }

    public async Task<MovimientoStockDto> RegistrarSalidaAsync(MovimientoCantidadDto dto, CancellationToken ct)
    {
        var producto = await ObtenerProductoActivoAsync(dto.ProductoId, ct);
        var movimiento = producto.RegistrarSalida(dto.Cantidad, dto.Motivo, dto.Referencia);
        await db.SaveChangesAsync(ct); // si otro proceso cambió el stock a la vez → DbUpdateConcurrencyException (409)
        return AMapear(movimiento, producto.Codigo);
    }

    public async Task<MovimientoStockDto> AjustarAsync(AjusteStockDto dto, CancellationToken ct)
    {
        var producto = await ObtenerProductoActivoAsync(dto.ProductoId, ct);
        var movimiento = producto.AjustarA(dto.StockContado, dto.Motivo);
        await db.SaveChangesAsync(ct);
        return AMapear(movimiento, producto.Codigo);
    }

    public async Task<ResultadoPaginado<MovimientoStockDto>> ListarMovimientosAsync(
        int? productoId, DateTime? desde, DateTime? hasta, Paginacion paginacion, CancellationToken ct)
    {
        var query = db.MovimientosStock.AsNoTracking();

        if (productoId is not null)
            query = query.Where(m => m.ProductoId == productoId);

        var desdeUtc = Fechas.Desde(desde);
        if (desdeUtc is not null)
            query = query.Where(m => m.FechaCreacion >= desdeUtc);

        var hastaUtc = Fechas.HastaExclusivo(hasta);
        if (hastaUtc is not null)
            query = query.Where(m => m.FechaCreacion < hastaUtc);

        var total = await query.CountAsync(ct);
        var filas = await query
            .OrderByDescending(m => m.FechaCreacion)
            .ThenByDescending(m => m.Id)
            .Skip(paginacion.Saltar)
            .Take(paginacion.TamanoValido)
            .Select(m => new
            {
                m.Id, m.ProductoId, ProductoCodigo = m.Producto.Codigo, m.Tipo,
                m.Cantidad, m.StockResultante, m.Motivo, m.Referencia, m.FechaCreacion
            })
            .ToListAsync(ct);

        var items = filas
            .Select(m => new MovimientoStockDto(m.Id, m.ProductoId, m.ProductoCodigo, m.Tipo.ToString(),
                m.Cantidad, m.StockResultante, m.Motivo, m.Referencia, m.FechaCreacion))
            .ToList();

        return new ResultadoPaginado<MovimientoStockDto>(items, paginacion.PaginaValida, paginacion.TamanoValido, total);
    }

    private async Task<Producto> ObtenerProductoActivoAsync(int id, CancellationToken ct)
    {
        var producto = await db.Productos.FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new NoEncontradoException("Producto", id);
        if (!producto.Activo)
            throw new ReglaNegocioException($"El producto {producto.Codigo} está inactivo.");
        return producto;
    }

    private static MovimientoStockDto AMapear(MovimientoStock m, string codigo) =>
        new(m.Id, m.ProductoId, codigo, m.Tipo.ToString(), m.Cantidad, m.StockResultante, m.Motivo, m.Referencia, m.FechaCreacion);
}
