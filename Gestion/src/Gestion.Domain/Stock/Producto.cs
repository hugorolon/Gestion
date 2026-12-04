using Gestion.Domain.Common;

namespace Gestion.Domain.Stock;

public class Producto : Entidad
{
    public string Codigo { get; set; } = string.Empty;
    public string Descripcion { get; set; } = string.Empty;

    /// <summary>Precio unitario sin impuestos.</summary>
    public decimal PrecioVenta { get; set; }

    /// <summary>Porcentaje de IVA aplicable (ej.: 0, 5, 10, 21).</summary>
    public decimal PorcentajeIva { get; set; }

    public decimal StockActual { get; private set; }
    public decimal StockMinimo { get; set; }
    public bool Activo { get; set; } = true;

    /// <summary>
    /// Token de concurrencia (columna de sistema xmin de PostgreSQL).
    /// Evita que dos ventas simultáneas descuenten el mismo stock.
    /// </summary>
    public uint Version { get; set; }

    public ICollection<MovimientoStock> Movimientos { get; set; } = new List<MovimientoStock>();

    public bool BajoMinimo => StockActual <= StockMinimo;

    public MovimientoStock RegistrarEntrada(decimal cantidad, string? motivo, string? referencia = null)
    {
        ValidarCantidadPositiva(cantidad);
        StockActual += cantidad;
        return CrearMovimiento(TipoMovimiento.Entrada, cantidad, motivo, referencia);
    }

    public MovimientoStock RegistrarSalida(decimal cantidad, string? motivo, string? referencia = null)
    {
        ValidarCantidadPositiva(cantidad);
        if (StockActual < cantidad)
            throw new ReglaNegocioException(
                $"Stock insuficiente para '{Descripcion}' ({Codigo}). Disponible: {StockActual}, solicitado: {cantidad}.");

        StockActual -= cantidad;
        return CrearMovimiento(TipoMovimiento.Salida, cantidad, motivo, referencia);
    }

    /// <summary>Fija el stock a un valor contado físicamente (inventario).</summary>
    public MovimientoStock AjustarA(decimal nuevoStock, string? motivo)
    {
        if (nuevoStock < 0)
            throw new ReglaNegocioException("El stock no puede ser negativo.");

        var diferencia = nuevoStock - StockActual;
        StockActual = nuevoStock;
        return CrearMovimiento(TipoMovimiento.Ajuste, diferencia, motivo, null);
    }

    private MovimientoStock CrearMovimiento(TipoMovimiento tipo, decimal cantidad, string? motivo, string? referencia)
    {
        var movimiento = new MovimientoStock
        {
            Producto = this,
            Tipo = tipo,
            Cantidad = cantidad,
            StockResultante = StockActual,
            Motivo = motivo,
            Referencia = referencia
        };
        Movimientos.Add(movimiento);
        FechaModificacion = DateTime.UtcNow;
        return movimiento;
    }

    private static void ValidarCantidadPositiva(decimal cantidad)
    {
        if (cantidad <= 0)
            throw new ReglaNegocioException("La cantidad debe ser mayor a cero.");
    }
}
