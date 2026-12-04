using Gestion.Domain.Clientes;
using Gestion.Domain.Common;

namespace Gestion.Domain.Facturacion;

public enum EstadoFactura
{
    Emitida,
    Anulada
}

public class Factura : Entidad
{
    /// <summary>Serie o punto de emisión, ej.: "001-001".</summary>
    public string Serie { get; set; } = string.Empty;

    /// <summary>Número correlativo, generado por una secuencia de PostgreSQL.</summary>
    public long Numero { get; set; }

    public DateTime Fecha { get; set; } = DateTime.UtcNow;

    public int ClienteId { get; set; }
    public Cliente Cliente { get; set; } = null!;

    public EstadoFactura Estado { get; set; } = EstadoFactura.Emitida;

    public decimal SubTotal { get; private set; }
    public decimal TotalIva { get; private set; }
    public decimal Total { get; private set; }

    public string? Observacion { get; set; }
    public string? MotivoAnulacion { get; set; }

    public ICollection<FacturaDetalle> Detalles { get; set; } = new List<FacturaDetalle>();

    public string NumeroComprobante => $"{Serie}-{Numero:D7}";

    public void AgregarDetalle(FacturaDetalle detalle)
    {
        Detalles.Add(detalle);
        RecalcularTotales();
    }

    public void RecalcularTotales()
    {
        SubTotal = Detalles.Sum(d => d.SubTotal);
        TotalIva = Detalles.Sum(d => d.MontoIva);
        Total = SubTotal + TotalIva;
    }

    public void Anular(string motivo)
    {
        if (Estado == EstadoFactura.Anulada)
            throw new ReglaNegocioException("La factura ya está anulada.");

        Estado = EstadoFactura.Anulada;
        MotivoAnulacion = motivo;
        FechaModificacion = DateTime.UtcNow;
    }
}
