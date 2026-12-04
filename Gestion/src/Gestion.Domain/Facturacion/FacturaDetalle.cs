using Gestion.Domain.Common;
using Gestion.Domain.Stock;

namespace Gestion.Domain.Facturacion;

public class FacturaDetalle : Entidad
{
    public int FacturaId { get; set; }
    public Factura Factura { get; set; } = null!;

    public int ProductoId { get; set; }
    public Producto Producto { get; set; } = null!;

    /// <summary>Copia de la descripción al momento de facturar (no cambia si luego se edita el producto).</summary>
    public string Descripcion { get; set; } = string.Empty;

    public decimal Cantidad { get; set; }
    public decimal PrecioUnitario { get; set; }
    public decimal PorcentajeIva { get; set; }

    public decimal SubTotal { get; private set; }
    public decimal MontoIva { get; private set; }
    public decimal Total => SubTotal + MontoIva;

    public static FacturaDetalle Crear(Producto producto, decimal cantidad, decimal? precioUnitario = null)
    {
        if (cantidad <= 0)
            throw new ReglaNegocioException("La cantidad de cada línea debe ser mayor a cero.");

        var precio = precioUnitario ?? producto.PrecioVenta;
        if (precio < 0)
            throw new ReglaNegocioException("El precio no puede ser negativo.");

        var subTotal = Math.Round(cantidad * precio, 2, MidpointRounding.AwayFromZero);

        return new FacturaDetalle
        {
            Producto = producto,
            ProductoId = producto.Id,
            Descripcion = producto.Descripcion,
            Cantidad = cantidad,
            PrecioUnitario = precio,
            PorcentajeIva = producto.PorcentajeIva,
            SubTotal = subTotal,
            MontoIva = Math.Round(subTotal * producto.PorcentajeIva / 100m, 2, MidpointRounding.AwayFromZero)
        };
    }
}
