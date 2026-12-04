using Gestion.Domain.Common;

namespace Gestion.Domain.Stock;

public enum TipoMovimiento
{
    Entrada,
    Salida,
    Ajuste
}

/// <summary>Historial (kardex) de cada cambio de stock.</summary>
public class MovimientoStock : Entidad
{
    public int ProductoId { get; set; }
    public Producto Producto { get; set; } = null!;

    public TipoMovimiento Tipo { get; set; }

    /// <summary>Cantidad movida. En los ajustes puede ser negativa.</summary>
    public decimal Cantidad { get; set; }

    public decimal StockResultante { get; set; }
    public string? Motivo { get; set; }

    /// <summary>Documento de origen, ej.: "FACTURA 001-001-0000015".</summary>
    public string? Referencia { get; set; }
}
