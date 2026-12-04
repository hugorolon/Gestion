using Gestion.Domain.Common;

namespace Gestion.Domain.Clientes;

public class Cliente : Entidad
{
    public string RazonSocial { get; set; } = string.Empty;

    /// <summary>Documento fiscal o de identidad (RUC, CI, CUIT, CNPJ, etc.).</summary>
    public string NumeroDocumento { get; set; } = string.Empty;

    public string? Email { get; set; }
    public string? Telefono { get; set; }
    public string? Direccion { get; set; }

    /// <summary>Baja lógica: los clientes con facturas no se borran físicamente.</summary>
    public bool Activo { get; set; } = true;
}
