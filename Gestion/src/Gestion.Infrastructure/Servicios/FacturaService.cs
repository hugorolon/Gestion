using Gestion.Application.Common;
using Gestion.Application.Facturacion;
using Gestion.Domain.Common;
using Gestion.Domain.Facturacion;
using Gestion.Domain.Stock;
using Gestion.Infrastructure.Persistencia;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Gestion.Infrastructure.Servicios;

public class FacturacionOptions
{
    public const string Seccion = "Facturacion";

    /// <summary>Serie / punto de emisión que se antepone al número, ej.: "001-001".</summary>
    public string Serie { get; set; } = "001-001";
}

public class FacturaService(AppDbContext db, IOptions<FacturacionOptions> opciones) : IFacturaService
{
    public async Task<ResultadoPaginado<FacturaResumenDto>> ListarAsync(
        int? clienteId, DateTime? desde, DateTime? hasta, Paginacion paginacion, CancellationToken ct)
    {
        var query = db.Facturas.AsNoTracking();

        if (clienteId is not null)
            query = query.Where(f => f.ClienteId == clienteId);

        var desdeUtc = Fechas.Desde(desde);
        if (desdeUtc is not null)
            query = query.Where(f => f.Fecha >= desdeUtc);

        var hastaUtc = Fechas.HastaExclusivo(hasta);
        if (hastaUtc is not null)
            query = query.Where(f => f.Fecha < hastaUtc);

        var total = await query.CountAsync(ct);
        var filas = await query
            .OrderByDescending(f => f.Fecha)
            .ThenByDescending(f => f.Id)
            .Skip(paginacion.Saltar)
            .Take(paginacion.TamanoValido)
            .Select(f => new { f.Id, f.Serie, f.Numero, f.Fecha, f.Cliente.RazonSocial, f.Estado, f.Total })
            .ToListAsync(ct);

        var items = filas
            .Select(f => new FacturaResumenDto(f.Id, $"{f.Serie}-{f.Numero:D7}", f.Fecha, f.RazonSocial, f.Estado.ToString(), f.Total))
            .ToList();

        return new ResultadoPaginado<FacturaResumenDto>(items, paginacion.PaginaValida, paginacion.TamanoValido, total);
    }

    public async Task<FacturaDto> ObtenerAsync(int id, CancellationToken ct)
    {
        var factura = await db.Facturas
            .AsNoTracking()
            .Include(f => f.Cliente)
            .Include(f => f.Detalles)
            .FirstOrDefaultAsync(f => f.Id == id, ct)
            ?? throw new NoEncontradoException("Factura", id);

        return AMapear(factura);
    }

    public async Task<FacturaDto> CrearAsync(CrearFacturaDto dto, CancellationToken ct)
    {
        var cliente = await db.Clientes.FirstOrDefaultAsync(c => c.Id == dto.ClienteId, ct)
            ?? throw new NoEncontradoException("Cliente", dto.ClienteId);
        if (!cliente.Activo)
            throw new ReglaNegocioException($"El cliente {cliente.RazonSocial} está inactivo.");

        var idsProductos = dto.Lineas.Select(l => l.ProductoId).Distinct().ToList();
        var productos = await db.Productos
            .Where(p => idsProductos.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id, ct);

        var factura = new Factura
        {
            Serie = opciones.Value.Serie,
            Cliente = cliente,
            ClienteId = cliente.Id,
            Observacion = dto.Observacion
        };

        // 1) Armar líneas y descontar stock en memoria.
        //    Si falta stock se lanza la excepción ANTES de tocar la base de datos.
        var movimientos = new List<MovimientoStock>();
        foreach (var linea in dto.Lineas)
        {
            if (!productos.TryGetValue(linea.ProductoId, out var producto))
                throw new NoEncontradoException("Producto", linea.ProductoId);
            if (!producto.Activo)
                throw new ReglaNegocioException($"El producto {producto.Codigo} está inactivo.");

            factura.AgregarDetalle(FacturaDetalle.Crear(producto, linea.Cantidad, linea.PrecioUnitario));
            movimientos.Add(producto.RegistrarSalida(linea.Cantidad, "Venta"));
        }

        // 2) Guardar todo en una transacción: factura + detalles + stock + movimientos.
        await using var transaccion = await db.Database.BeginTransactionAsync(ct);

        db.Facturas.Add(factura);
        await db.SaveChangesAsync(ct); // aquí PostgreSQL asigna el número (secuencia) y valida la concurrencia del stock

        var referencia = $"FACTURA {factura.NumeroComprobante}";
        foreach (var movimiento in movimientos)
            movimiento.Referencia = referencia;
        await db.SaveChangesAsync(ct);

        await transaccion.CommitAsync(ct);

        return AMapear(factura);
    }

    public async Task<FacturaDto> AnularAsync(int id, AnularFacturaDto dto, CancellationToken ct)
    {
        var factura = await db.Facturas
            .Include(f => f.Cliente)
            .Include(f => f.Detalles).ThenInclude(d => d.Producto)
            .FirstOrDefaultAsync(f => f.Id == id, ct)
            ?? throw new NoEncontradoException("Factura", id);

        factura.Anular(dto.Motivo);

        // Devolver al stock lo que se había vendido.
        var referencia = $"ANULACION {factura.NumeroComprobante}";
        foreach (var detalle in factura.Detalles)
            detalle.Producto.RegistrarEntrada(detalle.Cantidad, "Anulación de factura", referencia);

        await db.SaveChangesAsync(ct); // un solo SaveChanges ya es transaccional
        return AMapear(factura);
    }

    private static FacturaDto AMapear(Factura f) => new(
        f.Id,
        f.NumeroComprobante,
        f.Fecha,
        f.ClienteId,
        f.Cliente.RazonSocial,
        f.Cliente.NumeroDocumento,
        f.Estado.ToString(),
        f.SubTotal,
        f.TotalIva,
        f.Total,
        f.Observacion,
        f.MotivoAnulacion,
        f.Detalles
            .OrderBy(d => d.Id)
            .Select(d => new FacturaDetalleDto(d.ProductoId, d.Descripcion, d.Cantidad, d.PrecioUnitario,
                d.PorcentajeIva, d.SubTotal, d.MontoIva, d.Total))
            .ToList());
}
