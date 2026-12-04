namespace Gestion.Domain.Common;

/// <summary>Clase base para todas las entidades persistidas.</summary>
public abstract class Entidad
{
    public int Id { get; set; }
    public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;
    public DateTime? FechaModificacion { get; set; }
}
