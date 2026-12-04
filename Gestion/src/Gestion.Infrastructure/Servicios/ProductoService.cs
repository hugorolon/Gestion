using Gestion.Application.Common;
using Gestion.Application.Stock;
using Gestion.Domain.Stock;
using Gestion.Infrastructure.Persistencia;
using Microsoft.EntityFrameworkCore;

namespace Gestion.Infrastructure.Servicios;

public class ProductoService(AppDbContext db) : IProductoService
{
    public async Task<ResultadoPaginado<ProductoDto>> ListarAsync(string? buscar, bool soloBajoMinimo, Paginacion paginacion, CancellationToken ct)
    {
        var query = db.Productos.AsNoTracking().Where(p => p.Activo);

        if (!string.IsNullOrWhiteSpace(buscar))
        {
            var patron = $"%{buscar.Trim()}%";
            query = query.Where(p => EF.Functions.ILike(p.Descripcion, patron) || EF.Functions.ILike(p.Codigo, patron));
        }

        if (soloBajoMinimo)
            query = query.Where(p => p.StockActual <= p.StockMinimo);

        var total = await query.CountAsync(ct);
        var items = await query
            .OrderBy(p => p.Descripcion)
            .Skip(paginacion.Saltar)
            .Take(paginacion.TamanoValido)
            .Select(p => new ProductoDto(p.Id, p.Codigo, p.Descripcion, p.PrecioVenta, p.PorcentajeIva,
                p.StockActual, p.StockMinimo, p.StockActual <= p.StockMinimo, p.Activo))
            .ToListAsync(ct);

        return new ResultadoPaginado<ProductoDto>(items, paginacion.PaginaValida, paginacion.TamanoValido, total);
    }

    public async Task<ProductoDto> ObtenerAsync(int id, CancellationToken ct)
    {
        var producto = await db.Productos.AsNoTracking().FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new NoEncontradoException("Producto", id);
        return AMapear(producto);
    }

    public async Task<ProductoDto> CrearAsync(CrearProductoDto dto, CancellationToken ct)
    {
        var codigo = dto.Codigo.Trim();
        if (await db.Productos.AnyAsync(p => p.Codigo == codigo, ct))
            throw new ConflictoException($"Ya existe un producto con el código {codigo}.");

        var producto = new Producto
        {
            Codigo = codigo,
            Descripcion = dto.Descripcion.Trim(),
            PrecioVenta = dto.PrecioVenta,
            PorcentajeIva = dto.PorcentajeIva,
            StockMinimo = dto.StockMinimo
        };

        // El stock inicial queda registrado como un movimiento de entrada (trazabilidad).
        if (dto.StockInicial > 0)
            producto.RegistrarEntrada(dto.StockInicial, "Stock inicial");

        db.Productos.Add(producto);
        await db.SaveChangesAsync(ct);
        return AMapear(producto);
    }

    public async Task<ProductoDto> ActualizarAsync(int id, ActualizarProductoDto dto, CancellationToken ct)
    {
        var producto = await db.Productos.FindAsync([id], ct) ?? throw new NoEncontradoException("Producto", id);

        var codigo = dto.Codigo.Trim();
        if (await db.Productos.AnyAsync(p => p.Codigo == codigo && p.Id != id, ct))
            throw new ConflictoException($"Ya existe otro producto con el código {codigo}.");

        producto.Codigo = codigo;
        producto.Descripcion = dto.Descripcion.Trim();
        producto.PrecioVenta = dto.PrecioVenta;
        producto.PorcentajeIva = dto.PorcentajeIva;
        producto.StockMinimo = dto.StockMinimo;

        await db.SaveChangesAsync(ct);
        return AMapear(producto);
    }

    public async Task DesactivarAsync(int id, CancellationToken ct)
    {
        var producto = await db.Productos.FindAsync([id], ct) ?? throw new NoEncontradoException("Producto", id);
        producto.Activo = false;
        await db.SaveChangesAsync(ct);
    }

    internal static ProductoDto AMapear(Producto p) =>
        new(p.Id, p.Codigo, p.Descripcion, p.PrecioVenta, p.PorcentajeIva, p.StockActual, p.StockMinimo, p.BajoMinimo, p.Activo);
}
